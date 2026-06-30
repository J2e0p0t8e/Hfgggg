/** @type {import('tailwindcss').Config} */
module.exports = {
  // 'class' requis sur web pour que NativeWind puisse changer le thème programmatiquement
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./hooks/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bitcoin: "#f7931a",
      },
    },
  },
  plugins: [],
};
