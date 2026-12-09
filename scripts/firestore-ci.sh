#!/usr/bin/env bash
set -euo pipefail
export FIRESTORE_EMULATOR_HOST=127.0.0.1:18481
jar="$RUNNER_TEMP/firestore.jar"
curl -fsSL --retry 2 https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.22.0.jar -o "$jar"
echo "9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c  $jar" | sha256sum -c -
"$JAVA_HOME_21_X64/bin/java" -jar "$jar" --host 127.0.0.1 --port 18481 > "$RUNNER_TEMP/firestore.log" 2>&1 &
emulator=$!
trap 'kill "$emulator" || true' EXIT
curl -fsS --retry 30 --retry-delay 1 --retry-connrefused "http://$FIRESTORE_EMULATOR_HOST/"
node --test "$@"
