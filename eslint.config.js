// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  {
    // The game screen runs a requestAnimationFrame loop that mutates the game
    // state held in a ref and re-renders every frame; reading that ref while
    // rendering is the point, not a mistake.
    files: ["src/screens/GameScreen.tsx"],
    rules: { "react-hooks/refs": "off", "react-hooks/purity": "off" },
  },
]);
