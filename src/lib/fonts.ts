import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";

/**
 * Typefaces, self-hosted at build time by next/font.
 *
 * - Geist: primary sans, used for UI and display type.
 * - Geist Mono: technical labels, indices and metadata.
 * - Instrument Serif: an expressive counterpoint for sparing editorial accents.
 *
 * Each exposes a CSS variable that `src/styles/tokens.css` binds to the
 * `font-sans`, `font-display`, `font-mono` and `font-serif` utilities.
 */
const sans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
  preload: false,
});

export const fontVariables = [sans.variable, mono.variable, serif.variable].join(" ");
