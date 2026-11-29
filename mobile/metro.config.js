const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const { withCrossOriginIsolation } = require("./scripts/with-cross-origin-isolation.cjs");

const config = getDefaultConfig(__dirname);
// expo-sqlite's web implementation loads a bundled SQLite WebAssembly module.
if (!config.resolver.assetExts.includes("wasm")) config.resolver.assetExts.push("wasm");
const appConfig = withNativeWind(config, { input: "./global.css" });
const nativewindMiddleware = appConfig.server.enhanceMiddleware;
appConfig.server.enhanceMiddleware = (middleware, metroServer) => {
  const enhanced = nativewindMiddleware ? nativewindMiddleware(middleware, metroServer) : middleware;
  return withCrossOriginIsolation(enhanced);
};
module.exports = appConfig;
