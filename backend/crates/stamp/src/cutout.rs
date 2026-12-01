//! "背景を消す": the subject of a photo, cut out by a segmentation model.
//!
//! The model is BiRefNet (MIT; `onnx-community/BiRefNet-ONNX`), a
//! salient-object model that finds the subject of everyday photos — a pet, a
//! dish, a thing, a person — on busy backgrounds too, with soft edges for fur
//! and hair. It runs on ONNX Runtime, loaded at run time from
//! `TOKULY_STAMP_ONNXRUNTIME`, on the device `TOKULY_STAMP_CUTOUT_DEVICE`
//! names: the GPU through CUDA (the full model in half precision, under a
//! second a photo), or the CPU with the lighter BiRefNet_lite (tens of
//! seconds and several GB a photo: for a server that has no GPU and can
//! spare them). Where it cannot run, requests answer `CUTOUT_UNAVAILABLE` and
//! the editors fall back to cutting by colour.
//!
//! The weights are not in the repository: each model is fetched from its
//! pinned URL on first use, checked against its pinned SHA-256 and kept in
//! `TOKULY_STAMP_CUTOUT_MODELS`.
use std::{
    io::Write as _,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
};

use image::{GrayImage, ImageFormat, RgbImage, imageops::FilterType};
use ndarray::Array4;
use ort::{
    environment::Environment,
    session::{Session, builder::SessionBuilder},
    value::Tensor,
};
use sha2::{Digest as _, Sha256};
use tokio::sync::OnceCell;
use tokuly_core::prelude::*;

use crate::config::{CutoutDevice, StampConfig};

/// The side of the square the model sees.
const SIDE: u32 = 1024;
/// The largest picture taken: the editor's working size.
pub const MAX_SIDE: u32 = 1024;

/// ImageNet's mean and spread per channel, which the model was trained on.
const MEAN: [f32; 3] = [0.485, 0.456, 0.406];
const STD: [f32; 3] = [0.229, 0.224, 0.225];

/// A model's weights: where they come from and what they must hash to.
struct Weights {
    file: &'static str,
    url: &'static str,
    sha256: &'static str,
}

/// BiRefNet in half precision, for the GPU.
const GPU_MODEL: Weights = Weights {
    file: "birefnet-fp16.onnx",
    url: "https://huggingface.co/onnx-community/BiRefNet-ONNX/resolve/main/onnx/model_fp16.onnx",
    sha256: "3654c741eb80bd926ada8fed1713b506ccf8d30eb1f6487e87eb9f234f33df09",
};

/// BiRefNet_lite, for the CPU: a third of the work, a little less exact.
const CPU_MODEL: Weights = Weights {
    file: "birefnet-lite.onnx",
    url: "https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/main/onnx/model.onnx",
    sha256: "5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333",
};

struct Engine {
    session: Mutex<Session>,
    device: CutoutDevice,
    /// The runtime's environment, which the session lives in.
    _environment: Environment,
}

/// The cut-out, loaded on first use (the runtime, the weights, the session).
#[derive(Clone)]
pub struct Cutout {
    device: CutoutDevice,
    runtime: PathBuf,
    models: PathBuf,
    engine: Arc<OnceCell<Option<Arc<Engine>>>>,
}

fn unavailable() -> AppError {
    AppError::unavailable("CUTOUT_UNAVAILABLE", "this server does not cut out pictures")
}

impl Cutout {
    pub fn new(cfg: &StampConfig) -> Self {
        Self {
            device: cfg.cutout_device,
            runtime: cfg.onnxruntime.clone(),
            models: cfg.cutout_models.clone(),
            engine: Arc::new(OnceCell::new()),
        }
    }

    /// Loads the model now rather than on the first request (worker start).
    /// A failure is logged; requests then answer `CUTOUT_UNAVAILABLE`.
    pub async fn warm_up(&self) {
        if let Some(engine) = self.engine().await {
            tracing::info!(device = ?engine.device, "stamp cut-out ready");
        }
    }

    async fn engine(&self) -> Option<Arc<Engine>> {
        self.engine
            .get_or_init(|| async {
                if self.device == CutoutDevice::Off {
                    return None;
                }
                match self.load().await {
                    Ok(engine) => Some(Arc::new(engine)),
                    Err(error) => {
                        tracing::error!(error = %format!("{error:#}"), "stamp cut-out could not start");
                        None
                    }
                }
            })
            .await
            .clone()
    }

    async fn load(&self) -> anyhow::Result<Engine> {
        let (runtime, device) = (self.runtime.clone(), self.device);
        // The runtime and the device first: without them, the weights are not worth fetching.
        let environment = tokio::task::spawn_blocking(move || -> anyhow::Result<_> {
            let environment = ort::init_from(&runtime)
                .map_err(|e| anyhow::anyhow!("ONNX Runtime at {}: {e}", runtime.display()))?
                .with_name("stamp-cutout")
                .build()?;
            session_builder(&environment, device)?;
            Ok(environment)
        })
        .await??;
        let weights = fetch(&self.models, if device == CutoutDevice::Gpu { &GPU_MODEL } else { &CPU_MODEL }).await?;
        tokio::task::spawn_blocking(move || {
            let mut session = session_builder(&environment, device)?.commit_from_file(&weights)?;
            // The first run sets the device up (CUDA picks its kernels): pay it here, not on a request.
            run(&mut session, &RgbImage::new(SIDE, SIDE))?;
            Ok(Engine { session: Mutex::new(session), device, _environment: environment })
        })
        .await?
    }

    /// The mask of the subject of `picture` (JPEG, PNG or WebP, at most
    /// [`MAX_SIDE`] on a side), as an 8-bit greyscale PNG of the same size.
    pub async fn cut_out(&self, picture: Vec<u8>) -> AppResult<Vec<u8>> {
        let image = decode(&picture)?;
        let engine = self.engine().await.ok_or_else(unavailable)?;
        tokio::task::spawn_blocking(move || {
            let mut session = engine.session.lock().map_err(|_| unavailable())?;
            let mask = run(&mut session, &image).map_err(|error| {
                tracing::error!(error = %format!("{error:#}"), "stamp cut-out failed");
                unavailable()
            })?;
            encode(&mask)
        })
        .await
        .map_err(|_| unavailable())?
    }
}

/// The picture as RGB; refuses anything that is not a picture, or is too big.
fn decode(bytes: &[u8]) -> AppResult<RgbImage> {
    let format = image::guess_format(bytes).ok();
    if !matches!(format, Some(ImageFormat::Jpeg | ImageFormat::Png | ImageFormat::WebP)) {
        bail!(invalid, "IMAGE_INVALID", "send a JPEG, PNG or WebP picture");
    }
    let image =
        image::load_from_memory(bytes).map_err(|_| AppError::invalid("IMAGE_INVALID", "the picture cannot be read"))?;
    ensure!(
        image.width() <= MAX_SIDE && image.height() <= MAX_SIDE,
        invalid,
        "IMAGE_TOO_LARGE",
        "the picture may be at most {MAX_SIDE} pixels on a side"
    );
    Ok(image.to_rgb8())
}

/// The model's input: the picture stretched to the square, normalised, channels first.
fn prepare(image: &RgbImage) -> Array4<f32> {
    let square = image::imageops::resize(image, SIDE, SIDE, FilterType::Triangle);
    let side = SIDE as usize;
    Array4::from_shape_fn((1, 3, side, side), |(_, channel, y, x)| {
        let value = f32::from(square.get_pixel(x as u32, y as u32)[channel]) / 255.0;
        (value - MEAN[channel]) / STD[channel]
    })
}

/// Runs the model: how likely each pixel is the subject, back at the picture's size.
fn run(session: &mut Session, image: &RgbImage) -> anyhow::Result<GrayImage> {
    let input = Tensor::from_array(prepare(image))?;
    let outputs = session.run(ort::inputs!["input_image" => input])?;
    let logits = outputs["output_image"].try_extract_array::<f32>()?;
    let side = SIDE as usize;
    anyhow::ensure!(logits.len() == side * side, "unexpected output of {} values", logits.len());
    let alpha: Vec<u8> = logits.iter().map(|&logit| (255.0 / (1.0 + (-logit).exp())).round() as u8).collect();
    let square = GrayImage::from_raw(SIDE, SIDE, alpha).ok_or_else(|| anyhow::anyhow!("mask buffer"))?;
    Ok(image::imageops::resize(&square, image.width(), image.height(), FilterType::Triangle))
}

fn encode(mask: &GrayImage) -> AppResult<Vec<u8>> {
    let mut png = std::io::Cursor::new(Vec::new());
    mask.write_to(&mut png, ImageFormat::Png).map_err(|e| AppError::internal(anyhow::anyhow!("mask PNG: {e}")))?;
    Ok(png.into_inner())
}

/// A session builder for `device`; on the GPU, failing when CUDA cannot be used.
fn session_builder(environment: &Environment, device: CutoutDevice) -> anyhow::Result<SessionBuilder> {
    let builder = Session::builder(environment)?;
    if device != CutoutDevice::Gpu {
        return Ok(builder);
    }
    builder
        .with_execution_providers([ort::ep::CUDA::default().build().error_on_failure()])
        .map_err(|e| anyhow::anyhow!("CUDA: {e}"))
}

/// The weights on disk, fetched and checked the first time.
async fn fetch(dir: &Path, weights: &Weights) -> anyhow::Result<PathBuf> {
    let path = dir.join(weights.file);
    if tokio::fs::try_exists(&path).await? {
        return Ok(path);
    }
    tokio::fs::create_dir_all(dir).await?;
    tracing::info!(url = weights.url, "fetching the stamp cut-out model");
    let partial = dir.join(format!("{}.part", weights.file));
    let mut response = reqwest::get(weights.url).await?.error_for_status()?;
    // A volume Docker created before the image had this directory is root's: chown it to our uid.
    let mut file = std::fs::File::create(&partial)
        .map_err(|e| anyhow::anyhow!("{} must be writable by this user: {e}", dir.display()))?;
    let mut hash = Sha256::new();
    while let Some(chunk) = response.chunk().await? {
        hash.update(&chunk);
        file.write_all(&chunk)?;
    }
    file.sync_all()?;
    let digest: String = hash.finalize().iter().map(|byte| format!("{byte:02x}")).collect();
    if digest != weights.sha256 {
        let _ = tokio::fs::remove_file(&partial).await;
        anyhow::bail!("{} hashed to {digest}, not the pinned {}", weights.url, weights.sha256);
    }
    tokio::fs::rename(&partial, &path).await?;
    Ok(path)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn png(width: u32, height: u32) -> Vec<u8> {
        let mut bytes = std::io::Cursor::new(Vec::new());
        RgbImage::new(width, height).write_to(&mut bytes, ImageFormat::Png).unwrap();
        bytes.into_inner()
    }

    fn reason(result: AppResult<RgbImage>) -> String {
        result.err().map(|error| error.reason.into_owned()).unwrap_or_default()
    }

    #[test]
    fn only_pictures_up_to_the_editors_size_are_taken() {
        assert_eq!(decode(&png(640, 480)).unwrap().dimensions(), (640, 480));
        assert_eq!(reason(decode(b"GIF89a not this")), "IMAGE_INVALID");
        assert_eq!(reason(decode(&png(1025, 10))), "IMAGE_TOO_LARGE");
    }

    #[test]
    fn the_model_sees_a_normalised_square() {
        let white = RgbImage::from_pixel(300, 200, image::Rgb([255, 255, 255]));
        let input = prepare(&white);
        assert_eq!(input.shape(), &[1, 3, SIDE as usize, SIDE as usize]);
        // White, in ImageNet's terms: (1 - mean) / std on every channel.
        for channel in 0..3 {
            let expected = (1.0 - MEAN[channel]) / STD[channel];
            assert!((input[[0, channel, 512, 512]] - expected).abs() < 1e-5);
        }
    }

    /// The real model, where the machine has it: `TOKULY_TEST_ONNXRUNTIME`
    /// (the library), `TOKULY_TEST_CUTOUT_MODELS` (a directory with, or for,
    /// the weights) and `TOKULY_TEST_CUTOUT_PHOTO` (a photo with one subject
    /// in the middle). `cargo test -p tokuly-stamp cutout -- --ignored`.
    #[tokio::test]
    #[ignore = "needs ONNX Runtime and the model's weights"]
    async fn a_photo_comes_back_with_its_subject_kept_and_its_background_gone() {
        let var = |name: &str| std::env::var(name).unwrap_or_else(|_| panic!("set {name}"));
        let cfg = StampConfig {
            cutout_device: std::env::var("TOKULY_TEST_CUTOUT_DEVICE").map_or(CutoutDevice::Gpu, |device| {
                <CutoutDevice as clap::ValueEnum>::from_str(&device, true).unwrap()
            }),
            onnxruntime: var("TOKULY_TEST_ONNXRUNTIME").into(),
            cutout_models: var("TOKULY_TEST_CUTOUT_MODELS").into(),
            ..StampConfig::default()
        };
        let mut photo = image::open(var("TOKULY_TEST_CUTOUT_PHOTO")).unwrap();
        photo = photo.resize(MAX_SIDE, MAX_SIDE, FilterType::Triangle);
        let mut jpeg = std::io::Cursor::new(Vec::new());
        photo.to_rgb8().write_to(&mut jpeg, ImageFormat::Jpeg).unwrap();

        let cutout = Cutout::new(&cfg);
        let jpeg = jpeg.into_inner();
        cutout.warm_up().await;
        let started = std::time::Instant::now();
        let mask = cutout.cut_out(jpeg).await.unwrap();
        let device = cutout.engine().await.unwrap().device;
        eprintln!("cut out on {device:?} in {:?} once loaded", started.elapsed());
        let mask = image::load_from_memory(&mask).unwrap().to_luma8();

        assert_eq!(mask.dimensions(), photo.to_rgb8().dimensions());
        let (width, height) = mask.dimensions();
        assert!(mask.get_pixel(width / 2, height / 2)[0] > 200, "the subject in the middle stays");
        assert!(mask.get_pixel(2, 2)[0] < 50, "a corner of the background goes");
    }
}
