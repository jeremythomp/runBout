/**
 * Replaces the Android 12+ centered splash (windowSplashScreenAnimatedIcon) with a
 * full-screen window background that matches iOS (scale/crop fill).
 * Uses withFinalizedMod so styles are patched after expo-splash-screen (dangerous mods run
 * first; finalized mods run after all other mods — see expo/config-plugins).
 * Must be registered last in app.config.js.
 */
const { withFinalizedMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const LAYER_LIST_FILE = "splashscreen_fullscreen.xml";
const NODPI_BASE = "splash_fullscreen_bg";

const SPLASH_SCREEN_STYLE = `
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowBackground">@drawable/splashscreen_fullscreen</item>
    <item name="postSplashScreenTheme">@style/AppTheme</item>
  </style>`;

function resolveSplashImage(config) {
  const rel =
    config.splash?.image ||
    config.expo?.splash?.image ||
    "./assets/images/bg.jpg";
  return rel.replace(/^\.\//, "");
}

function withAndroidFullscreenSplash(config) {
  return withFinalizedMod(config, [
    "android",
    async (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const splashRelative = resolveSplashImage(cfg);
      const source = path.join(projectRoot, splashRelative);
      if (!(await fs.promises.stat(source).catch(() => null))) {
        throw new Error(
          `[withAndroidFullscreenSplash] Splash image not found: ${source}`
        );
      }
      const ext = path.extname(source) || ".jpg";
      const destDir = path.join(
        projectRoot,
        "android",
        "app",
        "src",
        "main",
        "res",
        "drawable-nodpi"
      );
      const dest = path.join(destDir, `${NODPI_BASE}${ext}`);
      await fs.promises.mkdir(destDir, { recursive: true });
      await fs.promises.copyFile(source, dest);

      const drawableDir = path.join(
        projectRoot,
        "android",
        "app",
        "src",
        "main",
        "res",
        "drawable"
      );
      const layerListPath = path.join(drawableDir, LAYER_LIST_FILE);
      const layerList = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item>
    <bitmap
      android:gravity="fill"
      android:src="@drawable/splash_fullscreen_bg" />
  </item>
</layer-list>
`;
      await fs.promises.writeFile(layerListPath, layerList, "utf8");

      const stylesPath = path.join(
        projectRoot,
        "android",
        "app",
        "src",
        "main",
        "res",
        "values",
        "styles.xml"
      );
      let content = await fs.promises.readFile(stylesPath, "utf8");
      const replaced = content.replace(
        /<style name="Theme\.App\.SplashScreen"[\s\S]*?<\/style>/m,
        SPLASH_SCREEN_STYLE
      );
      if (replaced === content) {
        throw new Error(
          "[withAndroidFullscreenSplash] Could not find Theme.App.SplashScreen in styles.xml"
        );
      }
      await fs.promises.writeFile(stylesPath, replaced, "utf8");

      return cfg;
    },
  ]);
}

module.exports = withAndroidFullscreenSplash;
