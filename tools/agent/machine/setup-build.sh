#!/usr/bin/env bash
# Shared Rust build set-up for many agents on one machine: sccache (40 GiB cache) behind rustc-gate,
# which limits concurrent compilations machine-wide, wired into every cargo build via ~/.cargo/config.toml.
: "${TOKULY_DEV_HOME:=$HOME/tokuly-dev}"
set -euo pipefail
D=$TOKULY_DEV_HOME
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$D/libexec" "$D/libexec-build" "$D/run/rustc-slots/heavy" "$D/run/rustc-slots/normal" "$HOME/.cargo/bin" "$HOME/.config/sccache"

# The real binary: sccache with sccache-rust-basedirs.patch, which lets the gate leave each
# agent's worktree and target directory out of the cache key. It must keep the name `sccache`
# (see rustc-gate). Built without the gate, which needs this binary to run; the patch it was
# built with is recorded next to it.
patch_sum=$(sha256sum < "$HERE/sccache-rust-basedirs.patch")
if [ "$(cat "$D/libexec/sccache.patch" 2>/dev/null)" != "$patch_sum" ]; then
  src="$D/libexec-build/sccache-0.19.0"
  rm -rf "$src"
  curl -sSfL https://static.crates.io/crates/sccache/sccache-0.19.0.crate | tar -xz -C "$D/libexec-build"
  patch -d "$src" -p1 < "$HERE/sccache-rust-basedirs.patch"
  RUSTC_WRAPPER= CARGO_TARGET_DIR="$src/target" cargo build --release --locked --manifest-path "$src/Cargo.toml"
  install -m 755 "$src/target/release/sccache" "$D/libexec/sccache.new"
  mv "$D/libexec/sccache.new" "$D/libexec/sccache"
  echo "$patch_sum" > "$D/libexec/sccache.patch"
  rm -rf "$src"
  echo "sccache rebuilt: give it the next SCCACHE_SERVER_PORT in rustc-gate; stop the old server once idle"
fi

# Renamed into place: bash reads a running script as it goes, and running gates keep the old file.
install -m 755 "$HERE/rustc-gate" "$HOME/.cargo/bin/sccache.new"
mv "$HOME/.cargo/bin/sccache.new" "$HOME/.cargo/bin/sccache"
printf '[cache.disk]\ndir = "%s/.cache/sccache"\nsize = 32212254720\n' "$HOME" > "$HOME/.config/sccache/config"
grep -q '^rustc-wrapper' "$HOME/.cargo/config.toml" 2>/dev/null || cat >> "$HOME/.cargo/config.toml" <<CFG

[build]
# A share per build; the machine-wide limit is the gate.
jobs = 6
rustc-wrapper = "$HOME/.cargo/bin/sccache"
CFG
echo "done: builds need CARGO_INCREMENTAL=0 for the cache to work"
