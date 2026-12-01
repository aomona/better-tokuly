# config/

`tokuly.toml` goes here; Compose mounts this directory read-only at `/etc/tokuly`. Without the file the backend runs on
defaults. `tools/init-env.sh` writes a first one. Everything else — precedence, every key, restarts — is in
[`docs/operate/configuration.md`](../docs/operate/configuration.md) and [`tokuly.example.toml`](../tokuly.example.toml).
