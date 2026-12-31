#!/usr/bin/env bash
# Installs and starts an Android phone emulator on the build server.
set -euo pipefail
export ANDROID_AVD_HOME="$HOME/.android/avd" # both tools must look in the same place
mkdir -p "$ANDROID_AVD_HOME"
IMAGE='system-images;android-35;google_apis;x86_64'
TOOLS="$ANDROID_HOME/cmdline-tools/latest/bin"
"$TOOLS/sdkmanager" --install emulator platform-tools "$IMAGE" < /dev/null
echo no | "$TOOLS/avdmanager" create avd -n phone -k "$IMAGE" -d pixel_6
exec "$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072
