#!/usr/bin/env bash
# Keeps the disk from filling up while many agents build: under the threshold, removes build
# outputs that nothing has touched for a while from the build directories (cargo rebuilds them
# when they are needed again, mostly from the shared cache). Start after a reboot:
#   nohup $TOKULY_DEV_HOME/diskguard.sh > $TOKULY_DEV_HOME/logs/diskguard.log 2>&1 &
# Since Rust 1.100 (#495) a build directory keeps each crate's outputs in
# debug/build/<crate>/<hash>/ (formerly debug/deps): whole <hash> directories go, oldest first,
# then incremental state; never the main checkout's API binary (target/main/debug/tokuly).
THRESHOLD_GB=${DISKGUARD_THRESHOLD_GB:-25}
TARGETS="${TOKULY_DEV_HOME:-$HOME/tokuly-dev}/target"
free_gb() { df --output=avail -BG /home | tail -1 | tr -dc 0-9; }
# Build directories a running cargo or rustc writes to: an old output there may still be
# linked into the build in progress, so they are left alone (two builds broke mid-way, 11/29).
idle_targets() {
  local busy
  busy=$(pgrep -a -f -- "$TARGETS/" | grep -oE "$TARGETS/[^/ ]+" | sort -u)
  for d in "$TARGETS"/*/; do
    d=${d%/}
    grep -qxF "$d" <<<"$busy" || echo "$d"
  done
}
while sleep 60; do
  before=$(free_gb)
  [ "$before" -ge "$THRESHOLD_GB" ] && continue
  mapfile -t idle < <(idle_targets)
  [ "${#idle[@]}" -eq 0 ] && continue
  for age in 120 45 15 5; do
    for t in "${idle[@]}"; do
    find "$t"/debug/build -mindepth 2 -maxdepth 2 -type d -mmin +"$age" -exec rm -rf {} + 2>/dev/null
    find "$t"/debug/incremental -mindepth 1 -maxdepth 1 -mmin +"$age" -exec rm -rf {} + 2>/dev/null
    # The old layout, for build directories made before 1.100.
    find "$t"/debug/deps -maxdepth 1 -type f -perm -u+x ! -name '*.so' ! -name '*.rlib' -size +20M -mmin +"$age" -delete 2>/dev/null
    done
    now=$(free_gb)
    echo "$(date '+%F %T') ${before} GB free < ${THRESHOLD_GB} GB: removed build outputs untouched for ${age} min, now ${now} GB"
    [ "$now" -ge "$THRESHOLD_GB" ] && break
  done
done
