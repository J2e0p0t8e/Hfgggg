const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Déclarer src/ comme dossier source supplémentaire
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, "src"),
];

config.resolver.nodeModulesPaths = [
  ...(config.resolver.nodeModulesPaths ?? []),
  path.resolve(__dirname, "node_modules"),
];

// Polyfill buffer pour react-native-svg (absent du runtime RN/Web)
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  buffer: path.resolve(__dirname, "node_modules/buffer"),
};

// Extensions web résolues en priorité
const defaultSourceExts = config.resolver.sourceExts ?? [];
config.resolver.sourceExts = [
  ...defaultSourceExts.filter(
    (e) => e !== "web.js" && e !== "web.ts" && e !== "web.tsx"
  ),
  "web.js",
  "web.ts",
  "web.tsx",
];

// Forcer react-native-svg sur web à utiliser les implémentations DOM
// (évite l'import de modules Node.js comme "buffer")
const svgLib = path.resolve(__dirname, "node_modules/react-native-svg/lib/commonjs");
const originalResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web") {
    // Entrée principale → index.js (qui réexporte via ReactNativeSVG)
    if (moduleName === "react-native-svg") {
      return {
        filePath: path.join(svgLib, "index.js"),
        type: "sourceFile",
      };
    }
    // Intercepter l'import interne de ReactNativeSVG → version web
    if (moduleName === "./ReactNativeSVG" || moduleName === "./ReactNativeSVG.js") {
      return {
        filePath: path.join(svgLib, "ReactNativeSVG.web.js"),
        type: "sourceFile",
      };
    }
    // Intercepter elements → version web
    if (moduleName === "./elements" || moduleName === "./elements.js") {
      return {
        filePath: path.join(svgLib, "elements.web.js"),
        type: "sourceFile",
      };
    }
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: "./global.css" });
