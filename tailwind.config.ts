import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F7F5",
        surface: "#FFFFFF",
        subtle: "#F2F2EF",
        ink: {
          DEFAULT: "#161614",
          secondary: "#575651",
          muted: "#87857E",
        },
        line: {
          DEFAULT: "#E4E4DF",
          strong: "#D0CFC7",
        },
        action: {
          DEFAULT: "#18181B",
          hover: "#2E2E33",
        },
        status: {
          success: "#15623B",
          "success-bg": "#ECF7F0",
          "success-border": "#C5E6D2",
          "success-dot": "#1D8A52",
          warning: "#8A5300",
          "warning-bg": "#FDF5E6",
          "warning-border": "#F0D9A8",
          "warning-dot": "#C97A00",
          danger: "#9B2226",
          "danger-bg": "#FDF0F0",
          "danger-border": "#F0C6C7",
          "danger-dot": "#C9353A",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
