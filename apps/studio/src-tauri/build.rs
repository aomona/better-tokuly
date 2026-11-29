#[path = "src/csp.rs"]
mod csp;

fn main() {
    // The release's content security policy, for the server of this build (`src/csp.rs`). The
    // configuration the Tauri CLI hands over (`--config`) comes in `TAURI_CONFIG` as well; the
    // policy goes on top of it, and the app's context (`generate_context!`) reads the result.
    println!("cargo:rerun-if-env-changed=VITE_TOKULY_URL");
    let server = std::env::var("VITE_TOKULY_URL").unwrap_or_else(|_| csp::DEFAULT_SERVER.to_owned());
    let policy = csp::release_csp(&server).unwrap_or_else(|error| panic!("VITE_TOKULY_URL: {error}"));
    let mut config: serde_json::Value = match std::env::var("TAURI_CONFIG") {
        Ok(json) => serde_json::from_str(&json).expect("TAURI_CONFIG is not JSON"),
        Err(_) => serde_json::json!({}),
    };
    config["app"]["security"]["csp"] = policy.into();
    println!("cargo:rustc-env=TAURI_CONFIG={config}");

    // The app's own commands are listed so that each needs a permission
    // (`capabilities/`), like a plugin's: nothing reaches them by default.
    let manifest =
        tauri_build::AppManifest::new().commands(&["read_refresh_token", "keep_refresh_token", "forget_refresh_token"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("failed to run the Tauri build script");
}
