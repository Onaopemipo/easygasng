const { brand } = require("../../../packages/design-system/colours.ts");
const { withMod } = require("expo/config-plugins");

// The image-free Expo splash preserves an existing storyboard's system colour.
// Apply only its launch background, after the stock image mod, in clean and incremental prebuilds.
module.exports = function withLaunchColour(config) {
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
};
