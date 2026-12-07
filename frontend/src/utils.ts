import type { CSSProperties } from "react"; // type for inline styles

// Turns seconds into "m:ss" (for example 215 becomes "3:35")
export function formatTime(seconds = 0): string {
  const safe = Number.isFinite(seconds) ? seconds : 0; // guard against NaN
  const m = Math.floor(safe / 60); // whole minutes
  const s = Math.floor(safe % 60).toString().padStart(2, "0"); // seconds with a leading zero
  return `${m}:${s}`; // combine them
}

// Makes a unique colourful gradient from a song title (used as cover art)
export function coverStyle(text: string): CSSProperties {
  let hue = 0; // will hold a number from 0 to 359
  for (const ch of text) hue = (hue * 31 + ch.charCodeAt(0)) % 360; // mix every letter in
  return { background: `linear-gradient(135deg, hsl(${hue} 80% 60%), hsl(${(hue + 60) % 360} 80% 42%))` }; // two shades
}

// Pulls a readable message out of any caught error
export const errMsg = (e: unknown): string => (e instanceof Error ? e.message : "Something went wrong");