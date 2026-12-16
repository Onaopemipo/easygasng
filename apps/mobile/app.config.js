const base = require("./app.json");
const { brand } = require("../../packages/design-system/colours.ts");
const { withMod } = require("expo/config-plugins");

// The image-free Expo splash preserves an existing storyboard's system colour.
// Apply only its launch background, after the stock image mod, in clean and incremental prebuilds.
function withLaunchColour(config) {
  return withMod(config, {
    platform: "ios",
    mod: "splashScreenStoryboard",
    action: async (mod) => {
      const view = mod.modResults.document.scenes[0].scene[0].objects[0].viewController[0].view[0];
      const rgb = brand.forest.slice(1).match(/../g).map((hex) => String(parseInt(hex, 16) / 255));
      view.color = [{ $: { key: "backgroundColor", red: rgb[0], green: rgb[1], blue: rgb[2], alpha: "1", colorSpace: "custom", customColorSpace: "sRGB" } }];
      return mod;
    },
  });
}

const localDemo = process.env.EAS_BUILD_PROFILE === "local-demo";
const production = process.env.EAS_BUILD_PROFILE === "production";
const origin = process.env.EXPO_PUBLIC_API_URL;
const mapsEnabled = process.env.EASYGAS_NATIVE_GOOGLE_MAPS_ENABLED === "true";
const iosMapsKey = mapsEnabled && process.env.EASYGAS_GOOGLE_MAPS_IOS_KEY;
const androidMapsKey =
  mapsEnabled && process.env.EASYGAS_GOOGLE_MAPS_ANDROID_KEY;

if (production) {
  let url;
  try {
    url = new URL(origin ?? "");
  } catch {
    throw new Error("Production native builds require EXPO_PUBLIC_API_URL.");
  }
  if (
    url.protocol !== "https:" ||
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error(
      "Production native API URL must be a public HTTPS origin, without /api, credentials or query.",
    );
  if (process.env.EASYGAS_NATIVE_IDENTIFIERS_CONFIRMED !== "true")
    throw new Error(
      "Confirm ownership of the EasyGas bundle/package identifiers before signed production builds.",
    );
}
if (localDemo) {
  const url = new URL(origin ?? "http://127.0.0.1:3003");
  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]", "10.0.2.2"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error(
      "Local demo builds require an explicit loopback backend origin.",
    );
}
module.exports = {
  ...base.expo,
  name: localDemo ? "EasyGas Local" : base.expo.name,
  backgroundColor: brand.forest,
  plugins: [
    ...(base.expo.plugins ?? []).map((plugin) => {
      if (!Array.isArray(plugin) || plugin[0] !== "expo-image-picker") return plugin;
      return [plugin[0], {
        ...plugin[1],
        cameraPermission: "Photograph the completed delivery or service with customer consent.",
        photosPermission: "Choose approved delivery or service evidence with customer consent.",
      }];
    }),
    withLaunchColour,
    ["expo-splash-screen", {
      backgroundColor: brand.forest,
      dark: { backgroundColor: brand.forest },
    }],
    "./plugins/with-workmanager-room",
    ["./plugins/with-local-android-network", { enabled: localDemo }],
    ...(iosMapsKey || androidMapsKey
      ? [
          [
            "react-native-maps",
            {
              ...(iosMapsKey ? { iosGoogleMapsApiKey: iosMapsKey } : {}),
              ...(androidMapsKey
                ? { androidGoogleMapsApiKey: androidMapsKey }
                : {}),
            },
          ],
        ]
      : []),
  ],
  extra: {
    ...base.expo.extra,
    driverCameraEnabled: true,
    riderMaps: { ios: Boolean(iosMapsKey), android: Boolean(androidMapsKey) },
    easygasRuntime: localDemo
      ? "local-demo"
      : production
        ? "production"
        : "preview",
  },
  ios: {
    ...base.expo.ios,
    ...(localDemo
      ? { bundleIdentifier: base.expo.ios.bundleIdentifier + ".local" }
      : {}),
  },
  android: {
    ...base.expo.android,
    ...(localDemo ? { package: base.expo.android.package + ".local" } : {}),
  },
};
