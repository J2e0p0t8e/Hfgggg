module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // DETTE-007 : jsxImportSource nativewind + preset expo dans le bon ordre
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: [
      [
        "module-resolver",
        {
          root: ["."],
          alias: { "@": "./src" },
          extensions: [".js", ".jsx", ".ts", ".tsx"],
        },
      ],
      // react-native-reanimated/plugin DOIT être en dernier
      "react-native-reanimated/plugin",
    ],
  };
};
