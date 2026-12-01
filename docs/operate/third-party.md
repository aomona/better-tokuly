# Third-party software

## FFmpeg

The published `backend` image carries FFmpeg for video conversion, as a separate program: the
[static-ffmpeg](https://github.com/wader/static-ffmpeg) build, which is **GPL-3.0-or-later**. Tokuly's own code stays
MIT, but redistributing the image brings the GPL's terms for the FFmpeg part: ship the licence text and say where the
source is (the static-ffmpeg repository and [ffmpeg.org](https://ffmpeg.org/download.html)).

## Rust crates

`THIRD-PARTY-NOTICES.html` lists every crate in the server (`tokuly` binary and `backend` image) with name, version,
licence and source. It is in the release archives (server binaries and the self-host kit) and in the image under
`/usr/share/doc/tokuly/`, generated from `backend/Cargo.lock` by [cargo-about](https://github.com/EmbarkStudios/cargo-about)
(`tools/ci/third-party-notices.sh`). Crates under MPL-2.0 are used unmodified; their sources are on the crates.io
pages the list links.

## Stamp cut-out

「背景を消す」 uses an ONNX build of [BiRefNet](https://github.com/ZhengPeng7/BiRefNet) (MIT):
[onnx-community/BiRefNet-ONNX](https://huggingface.co/onnx-community/BiRefNet-ONNX) and
[BiRefNet_lite-ONNX](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX), run by
[ONNX Runtime](https://github.com/microsoft/onnxruntime) (MIT). The `backend` image carries ONNX Runtime and NVIDIA's
CUDA and cuDNN runtime libraries (redistributable under NVIDIA's
[CUDA EULA](https://docs.nvidia.com/cuda/eula/) and the
[cuDNN SLA](https://docs.nvidia.com/deeplearning/cudnn/latest/reference/eula.html)); the model weights are not in the
image and download on first use ([`hardware.md`](hardware.md#gpu)).

## Data

Time-zone boundaries come from [timezone-boundary-builder](https://github.com/evansiroky/timezone-boundary-builder)
(© OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)), embedded through the `tzf`
crates. Place and boundary data: [`backend/crates/geo/data/README.md`](../../backend/crates/geo/data/README.md).

## Dashboards

The PostgreSQL, Valkey and NATS dashboards of the `monitoring` profile come from the exporter projects (Apache-2.0 or
MIT); sources and licences are in [`infra/grafana/dashboards/Infrastructure/NOTICE.md`](../../infra/grafana/dashboards/Infrastructure/NOTICE.md).
