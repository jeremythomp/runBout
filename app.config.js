const fs = require("fs");
const path = require("path");

let didWarnMapsFallback = false;

/**
 * Read Android `current_key` from google-services.json (same Google Cloud project as Firebase).
 * Enable "Maps SDK for Android" and "Maps SDK for iOS" for that key in Google Cloud Console.
 */
function getFirebaseGoogleServicesApiKey() {
  try {
    const p = path.join(__dirname, "google-services.json");
    const json = JSON.parse(fs.readFileSync(p, "utf8"));
    return json?.client?.[0]?.api_key?.[0]?.current_key ?? "";
  } catch {
    return "";
  }
}

/**
 * Extends static app.json and adds react-native-maps native config.
 * Set at prebuild/build time (EAS secrets or local .env):
 *   GOOGLE_MAPS_API_KEY or EXPO_PUBLIC_GOOGLE_MAPS_API_KEY — shared key
 *   GOOGLE_MAPS_ANDROID_API_KEY / GOOGLE_MAPS_IOS_API_KEY — optional overrides
 * If those are unset, keys fall back to google-services.json `current_key` (see getFirebaseGoogleServicesApiKey).
 *
 * The Android fullscreen launch image is applied by `plugins/withAndroidFullscreenSplash.js`
 * and must be listed after all other plugins (after expo-splash-screen) so it overrides
 * Theme.App.SplashScreen. The `enableFullScreenImage_legacy` flag in app.json is iOS-only
 * (see Expo splash-screen docs); Android relies on the custom plugin.
 */
module.exports = ({ config }) => {
  const sharedKey =
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
    "";

  const firebaseKey = getFirebaseGoogleServicesApiKey();
  const androidKey =
    process.env.GOOGLE_MAPS_ANDROID_API_KEY || sharedKey || firebaseKey || "";
  const iosKey =
    process.env.GOOGLE_MAPS_IOS_API_KEY || sharedKey || firebaseKey || "";

  if (!androidKey) {
    // react-native-maps plugin omits com.google.android.geo.API_KEY when empty → runtime crash
    // on the map screen (IllegalStateException: API key not found).
    console.warn(
      "\n[app.config] No Google Maps API key: set env vars or add google-services.json, then run: npx expo prebuild -p android\n"
    );
  } else if (!sharedKey && !process.env.GOOGLE_MAPS_ANDROID_API_KEY && firebaseKey) {
    if (!didWarnMapsFallback) {
      didWarnMapsFallback = true;
      console.warn(
        "[app.config] Using API key from google-services.json for Maps. Enable Maps SDK (Android / iOS) for that key in Google Cloud → APIs & Services."
      );
    }
  }

  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
      [
        "react-native-maps",
        {
          androidGoogleMapsApiKey: androidKey,
          iosGoogleMapsApiKey: iosKey,
        },
      ],
      "./plugins/withAndroidFullscreenSplash.js",
      "./plugins/withIosPodfileFirebaseLinking.js",
    ],
  };
};
