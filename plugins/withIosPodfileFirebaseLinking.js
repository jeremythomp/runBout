/**
 * Runs in the iOS **finalized** mod pass (after Expo writes ios/Podfile) so `expo prebuild --clean`
 * still sets $RNFirebaseAsStaticFramework for @react-native-firebase with `use_frameworks! :static`.
 */
const { withFinalizedMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const FIREBASE_STATIC = "$RNFirebaseAsStaticFramework = true";

function patchPodfile(contents) {
  if (contents.includes(FIREBASE_STATIC)) {
    return contents;
  }
  if (/^ENV\['RNS_GAMMA_ENABLED'\]/m.test(contents)) {
    return contents.replace(
      /^(ENV\['RNS_GAMMA_ENABLED'\][^\n]*\n)/m,
      `$1# @react-native-firebase with use_frameworks! :static (expo-build-properties)\n${FIREBASE_STATIC}\n`
    );
  }
  return `${FIREBASE_STATIC}\n\n${contents}`;
}

module.exports = function withIosPodfileFirebaseLinking(config) {
  return withFinalizedMod(config, [
    "ios",
    async (cfg) => {
      const podfilePath = path.join(cfg.modRequest.projectRoot, "ios", "Podfile");
      if (!(await fs.promises.stat(podfilePath).catch(() => null))) {
        return cfg;
      }
      const before = await fs.promises.readFile(podfilePath, "utf8");
      const after = patchPodfile(before);
      if (after !== before) {
        await fs.promises.writeFile(podfilePath, after, "utf8");
      }
      return cfg;
    },
  ]);
};
