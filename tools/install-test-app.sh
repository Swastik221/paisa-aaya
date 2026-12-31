#!/usr/bin/env bash
# Waits for the emulator to finish starting, then installs the test app, or the file given.
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$PATH"
for _ in $(seq 210); do
  if [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; then
    # The slow emulator's own home screen can freeze and cover the app. The tests check our app for freezes themselves.
    adb shell settings put global hide_error_dialogs 1
    adb shell settings put global window_animation_scale 0
    adb shell settings put global transition_animation_scale 0
    adb shell svc power stayon true
    adb shell input keyevent 82
    adb install "${1:-android/app/build/outputs/apk/debug/app-debug.apk}"
    exit 0
  fi
  if ! pgrep -f 'tools/emulator.sh|emulator.*-avd phone' > /dev/null; then break; fi
  sleep 2
done
echo 'The emulator did not start.'
tail -40 emulator.log
exit 1
