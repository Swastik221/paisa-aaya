#!/usr/bin/env bash
# Signs a build made on GitHub, on this Mac: tools/release.sh <folder with the "store" files> <version>
# The key stays in launch/signing and is never uploaded.
set -euo pipefail
cd "$(dirname "$0")/.."
BUILT=$1
VERSION=$2
KEYS=launch/signing
OUT=launch/app
UNSIGNED="$BUILT/outputs/apk/release/app-release-unsigned.apk"
SIGNER="$BUILT/outputs/apksigner.jar"
mkdir -p "$OUT"

java -jar "$SIGNER" sign --ks "$KEYS/paisa-aaya.p12" --ks-key-alias paisa-aaya --ks-pass "file:$KEYS/password.txt" \
  --v4-signing-enabled false --out "$OUT/paisa-aaya.apk" "$UNSIGNED"
java -jar "$SIGNER" verify --min-sdk-version 26 --print-certs "$OUT/paisa-aaya.apk" | grep -E 'DN|SHA-256'

# The Play Store takes a bundle, signed with the same key.
cp "$BUILT/outputs/bundle/release/app-release.aab" "$OUT/paisa-aaya.aab"
jarsigner -keystore "$KEYS/paisa-aaya.p12" -storetype PKCS12 -storepass:file "$KEYS/password.txt" "$OUT/paisa-aaya.aab" paisa-aaya > /dev/null

SHA=$(shasum -a 256 "$OUT/paisa-aaya.apk" | cut -d ' ' -f 1)
MB=$(python3 -c "import os, sys; print(f'{os.path.getsize(sys.argv[1]) / 1e6:.1f}')" "$OUT/paisa-aaya.apk")
cat > site/download/version.js <<EOF
// Written by tools/release.sh for each release.
export const APP = {
  version: '$VERSION',
  mb: '$MB',
  sha256: '$SHA',
  file: 'https://github.com/Swastik221/paisa-aaya/releases/download/v$VERSION/paisa-aaya.apk',
};
EOF
echo "Signed $OUT/paisa-aaya.apk ($MB MB)"
echo "$SHA"
