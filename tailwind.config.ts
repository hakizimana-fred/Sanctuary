import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: v("obsidian"),
        midnight: v("midnight"),
        charcoal: v("charcoal"),
        gold: v("gold"),
        bronze: v("bronze"),
        ivory: v("ivory"),
        forest: v("forest"),
        slate: v("slate"),
        parchment: v("parchment"),
        line: v("line"),
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
