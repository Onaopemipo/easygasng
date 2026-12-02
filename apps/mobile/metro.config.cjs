const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
// Shared React hooks must use the native app's own React/runtime dependencies.
// Never resolve the web workspace React copy for a native bundle.
config.watchFolders = [
  ...(config.watchFolders || []),
  path.resolve(__dirname, "../../packages"),
];
config.resolver.disableHierarchicalLookup = true;
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
module.exports = config;
