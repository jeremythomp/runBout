#!/bin/bash

# Script to start Android emulator if not already running

# Set Android SDK path
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools

# Get the emulator name (you can change this if you want to use a different emulator)
EMULATOR_NAME="Pixel_8"

# Check if an emulator is already running
if [ "$(adb devices | grep emulator | wc -l)" -gt 0 ]; then
    echo "✓ Android emulator is already running"
    exit 0
fi

# Check if the emulator exists
if ! $ANDROID_HOME/emulator/emulator -list-avds | grep -q "^${EMULATOR_NAME}$"; then
    echo "❌ Emulator '${EMULATOR_NAME}' not found."
    echo "Available emulators:"
    $ANDROID_HOME/emulator/emulator -list-avds
    exit 1
fi

# Start the emulator in the background
echo "🚀 Starting Android emulator: ${EMULATOR_NAME}..."
$ANDROID_HOME/emulator/emulator -avd $EMULATOR_NAME -no-snapshot-load > /dev/null 2>&1 &

# Wait for the emulator to boot
echo "⏳ Waiting for emulator to boot (this may take a minute)..."
adb wait-for-device

# Wait for the boot to complete
BOOT_COMPLETED=false
TIMEOUT=120
ELAPSED=0

while [ "$BOOT_COMPLETED" = false ] && [ $ELAPSED -lt $TIMEOUT ]; do
    BOOT_STATUS=$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')
    if [ "$BOOT_STATUS" = "1" ]; then
        BOOT_COMPLETED=true
    else
        sleep 2
        ELAPSED=$((ELAPSED + 2))
        echo "⏳ Still waiting... (${ELAPSED}s)"
    fi
done

if [ "$BOOT_COMPLETED" = true ]; then
    echo "✓ Android emulator is ready!"
    exit 0
else
    echo "❌ Emulator boot timed out after ${TIMEOUT} seconds"
    exit 1
fi

