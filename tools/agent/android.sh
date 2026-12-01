#!/usr/bin/env bash
# The local Android emulator (needs /dev/kvm; the dev container has it).
# Same device as CI: API 34, google_apis, x86_64, Pixel 6, headless, software GPU.
#   android.sh start | stop | status | env | locale <ja-JP|en-US> | shot <file.png>
#   android.sh use <command…>   run a command (an APK install, a Maestro run) holding the emulator alone;
#                               others wait for it. adb installs, `adb shell pm`, `adb emu kill` and
#                               `maestro test` outside `use` take the same lock on their own
#                               (machine/emulator-lock, put in place by setup-android.sh).
#   android.sh small <command…> the same on a small phone (AVD `tokuly-small`: 320x640 mdpi, the
#                               smallest screen the app is laid out for): the Pixel 6 makes way for it
#                               while the command runs and comes back after. The app and its data stay
#                               with each AVD, so install the APK inside the command.
#   android.sh fold <command…>  the same on a foldable (AVD `tokuly-fold`, the 7.6" Fold profile), unfolded at
#                               boot; `adb emu fold` / `adb emu unfold` change its posture.
# `eval "$(android.sh env)"` puts adb, emulator and maestro on PATH.
# Everything lives in the home volume (~/tokuly-dev/android, ~/.maestro), so it survives a
# container recreate; only one emulator runs at a time (port 5554), shared by everyone.
set -euo pipefail
A=${TOKULY_DEV_HOME:-$HOME/tokuly-dev}/android
export ANDROID_HOME=$A ANDROID_SDK_ROOT=$A ANDROID_AVD_HOME=$A/avd JAVA_HOME=${TOKULY_DEV_HOME:-$HOME/tokuly-dev}/jdk/current
PATH=$JAVA_HOME/bin:$A/platform-tools:$A/emulator:$HOME/.maestro/bin:$PATH
PID=${TOKULY_DEV_HOME:-$HOME/tokuly-dev}/run/emulator.pid
LOG=${TOKULY_DEV_HOME:-$HOME/tokuly-dev}/logs/emulator.log
running() { [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; }
# The emulator's lock, which installs and Maestro runs outside `use` take too (adb and maestro
# are wrapped: machine/emulator-lock). Held already inside `use`: a nested call goes on. A
# `use` says so (TOKULY_EMULATOR_LOCK=held); an older android.sh handed down its locked
# descriptor of the lock file instead.
LOCK=${TOKULY_DEV_HOME:-$HOME/tokuly-dev}/run/emulator.lock
hold() {
  local fd
  for fd in "/proc/$$/fd"/*; do
    [ "$(readlink -f "$fd" 2>/dev/null)" = "$(readlink -f "$LOCK")" ] && export TOKULY_EMULATOR_LOCK=held
  done
  [ "${TOKULY_EMULATOR_LOCK:-}" = held ] && return
  mkdir -p "${LOCK%/*}"
  # Opened without truncating: a waiter must not wipe the holder's line.
  exec 9<>"$LOCK"
  flock -n 9 || { echo "emulator in use by another agent; waiting…" >&2; flock 9; }
  export TOKULY_EMULATOR_LOCK=held
  printf 'pid=%s since=%s worktree=%s command=%s\n' "$$" "$(date '+%F %T')" \
    "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" "android.sh $*" >"$LOCK"
}
# Who holds the lock now, or who held it last.
holder() {
  [ -s "$LOCK" ] || { echo "lock: free"; return; }
  if (exec 8<"$LOCK"; flock -n 8); then echo "lock: free (last: $(cat "$LOCK"))"; else echo "lock: held by $(cat "$LOCK")"; fi
}
# A cold boot on a busy machine can leave System UI "not responding", and its dialog covers
# every flow: wait for the boot to settle, then restart a System UI that hangs.
settle() {
  sleep 30
  if adb shell dumpsys window | grep -q 'mCurrentFocus=.*Not Responding'; then
    adb root >/dev/null 2>&1; sleep 2
    adb shell pkill -f com.android.systemui || true; sleep 20
  fi
}
boot() { # <avd>
  [ -w /dev/kvm ] || { echo "no /dev/kvm: the emulator would be far too slow" >&2; exit 1; }
  # The log of the emulator before stays (how it ended), and the one before that.
  [ -f "$LOG.1" ] && mv -f "$LOG.1" "$LOG.2"
  [ -f "$LOG" ] && mv -f "$LOG" "$LOG.1"
  nohup emulator -avd "$1" -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect \
    -camera-front emulated -camera-back emulated -no-snapshot-save >"$LOG" 2>&1 9>&- &
  echo $! >"$PID"
  adb wait-for-device
  for _ in $(seq 1 100); do
    [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && { settle; echo "emulator ready ($1)"; return; }
    sleep 3
  done
  echo "emulator did not finish booting; see $LOG" >&2; exit 1
}
halt() {
  if running; then
    adb emu kill >/dev/null 2>&1 || kill "$(cat "$PID")"
    while kill -0 "$(cat "$PID")" 2>/dev/null; do sleep 1; done
  fi
  rm -f "$PID"
}
# Maestro's `addMedia` copies a fixture into shared storage on every run and never takes it back;
# with about 32 copies of one name, MediaProvider cannot make up another and `addMedia` fails.
# The copies (and their rows in MediaStore) go before each command run under `use`.
clean_media() {
  running || return 0
  adb shell "rm -f /sdcard/Pictures/story*.jpg /sdcard/Movies/short*.mp4 /sdcard/DCIM/story*.jpg /sdcard/DCIM/short*.mp4; \
    content delete --uri content://media/external/file \
      --where \"_display_name LIKE 'story%.jpg' OR _display_name LIKE 'short%.mp4'\"" >/dev/null 2>&1 || true
}
case "${1:-status}" in
  env)
    printf 'export ANDROID_HOME=%s ANDROID_SDK_ROOT=%s ANDROID_AVD_HOME=%s/avd JAVA_HOME=%s\n' "$A" "$A" "$A" "$JAVA_HOME"
    printf 'export PATH=%s/bin:%s/platform-tools:%s/emulator:%s/.maestro/bin:$PATH\n' "$JAVA_HOME" "$A" "$A" "$HOME" ;;
  start)
    if running; then echo "emulator already running (pid $(cat "$PID"))"; exit 0; fi
    boot tokuly ;;
  stop)
    hold stop; halt; echo stopped ;;
  status)
    if running; then echo "running (pid $(cat "$PID"))"; adb devices | tail -n +2; else echo "stopped"; fi
    holder ;;
  locale)
    # en-US (default, same as CI) for Maestro flows: with ja-JP, Gboard turns typed handles into kana.
    # For Japanese screenshots: sign in under en-US, then `locale ja-JP`; the app keeps its session.
    hold locale "${2:-}"
    adb root >/dev/null 2>&1; sleep 2
    adb shell "setprop persist.sys.locale ${2:?ja-JP|en-US}; setprop ctl.restart zygote"
    sleep 20; adb wait-for-device
    for _ in $(seq 1 60); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 3; done
    echo "locale $(adb shell getprop persist.sys.locale | tr -d '\r')" ;;
  use)
    shift; [ $# -gt 0 ] || { echo "usage: android.sh use <command…>" >&2; exit 2; }
    hold use "$@"
    clean_media
    "$@" ;;
  small|fold)
    avd=tokuly-$1; shift; [ $# -gt 0 ] || { echo "usage: android.sh small|fold <command…>" >&2; exit 2; }
    [ -d "$A/avd/$avd.avd" ] || { echo "no AVD $avd: run tools/agent/machine/setup-android.sh" >&2; exit 1; }
    hold "${avd#tokuly-}" "$@"
    was_running=false; running && was_running=true
    trap 'halt; if $was_running; then boot tokuly; fi' EXIT
    halt; boot "$avd"
    clean_media
    "$@" ;;
  shot)
    adb exec-out screencap -p >"${2:?file.png}"; echo "${2}" ;;
  *) echo "usage: android.sh start|stop|status|env|locale <tag>|shot <file>|use <command…>|small|fold <command…>" >&2; exit 2 ;;
esac
