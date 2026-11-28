fn main() {
    // The app's own commands are listed so that each needs a permission
    // (`capabilities/`), like a plugin's: nothing reaches them by default.
    let manifest =
        tauri_build::AppManifest::new().commands(&["read_refresh_token", "keep_refresh_token", "forget_refresh_token"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("failed to run the Tauri build script");
}
