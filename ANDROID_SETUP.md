# Android Emulator Setup Guide

## What Was Fixed

The issue was that your Android SDK tools weren't accessible from the command line. This has been resolved by:

1. ✅ Adding Android SDK paths to your `.zshrc` configuration
2. ✅ Creating an automatic emulator launch script
3. ✅ Adding new npm commands for easier Android development

## Next Steps

### 1. Reload Your Shell Configuration

Open a **NEW terminal window** or run:
```bash
source ~/.zshrc
```

This will load the Android SDK environment variables.

### 2. Verify the Setup

You can verify the setup by running:
```bash
which emulator
# Should output: /Users/jeremythompson/Library/Android/sdk/emulator/emulator

which adb
# Should output: /Users/jeremythompson/Library/Android/sdk/platform-tools/adb

emulator -list-avds
# Should output: Pixel_8
```

## New NPM Commands

### Option 1: Automatic (Recommended)
This will automatically start the emulator and launch your app:
```bash
npm run android:auto
```

### Option 2: Manual Two-Step
Start the emulator first:
```bash
npm run android:emulator
```

Then in another terminal, run your app:
```bash
npm run android
```

### Option 3: Using Expo Dev Client
If you prefer the Expo development server:
```bash
# Start the emulator
npm run android:emulator

# In another terminal, start Expo
npm start
# Then press 'a' for Android
```

## Troubleshooting

### Issue: "emulator: command not found"
- Make sure you opened a NEW terminal window after the setup
- Or run: `source ~/.zshrc`

### Issue: Emulator starts but app doesn't install
- Make sure the emulator has fully booted (you can see the home screen)
- Check that adb can see the device: `adb devices`
- If needed, restart adb: `adb kill-server && adb start-server`

### Issue: Want to use a different emulator
Edit the script at `scripts/start-android-emulator.sh` and change:
```bash
EMULATOR_NAME="Pixel_8"
```
to your preferred emulator name (list available with: `emulator -list-avds`)

## What the Script Does

The `start-android-emulator.sh` script:
1. Checks if an emulator is already running (won't start duplicate)
2. Starts the Pixel_8 emulator in the background
3. Waits for the emulator to fully boot (up to 120 seconds)
4. Reports when ready or if there's an issue

## Creating Additional Emulators

To create more Android emulators:
1. Open Android Studio
2. Go to: Tools → Device Manager
3. Click "Create Device"
4. Choose a device definition and Android version
5. The new emulator will be available via `emulator -list-avds`

