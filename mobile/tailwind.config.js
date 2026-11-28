/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        start: {
          paper: "#FBF5EF",
          card: "#FFFDFC",
          ink: "#39262C",
          muted: "#846E73",
          rose: "#E45C79",
          roseSoft: "#F7D9DF",
          wine: "#781F3D",
          line: "#EEDDD9"
        }
      }
    }
  },
  plugins: []
};
