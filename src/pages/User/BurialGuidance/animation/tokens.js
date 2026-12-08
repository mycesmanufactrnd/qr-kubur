// One design system for every Burial Guidance simulation (all tabs, both genders):
// same palette, stroke, stage size, timing and easing. Scenes must not introduce
// their own colours or easings — add a token here instead.

// Palette: warm off-white, ivory, muted Islamic green, sage, subtle gold,
// soft dark-grey outlines, charcoal text, light beige.
export const C = {
  bg: "#f7f3ec",
  ivory: "#fbf8f2",
  beige: "#ece3d3",
  beigeDark: "#d9cbb3",
  green: "#2f6b52",
  greenSoft: "#4f8a6f",
  sage: "#9db8a4",
  sageLight: "#dce8de",
  gold: "#c9a24b",
  goldLight: "#f1e4bf",
  line: "#545a5f",
  lineSoft: "#9aa09f",
  text: "#2b2f33",
  // the deceased is always covered: white shroud / sheet, or an opaque sage sarong
  cloth: "#ffffff",
  clothShade: "#e6e2da",
  sarong: "#c9d8cc",
  sarongShade: "#adc2b3",
  // the living are simple, featureless figures in muted robes
  robe: "#6f8f7e",
  robeDark: "#56735f",
  robeLight: "#a9bfb1",
  head: "#d8c8b2",
  cap: "#f4f1ea",
  tudung: "#8fa99a",
  glove: "#9fc9c0",
  water: "#86b9d3",
  waterLight: "#cfe5ef",
  wood: "#c8ab82",
  woodDark: "#a98c61",
  soil: "#a98a66",
  soilDark: "#86694a",
  soilLight: "#c9ae8a",
  grass: "#a9c3a5",
};

export const STROKE = 1.4;
export const FONT = "'Outfit', 'Inter', system-ui, sans-serif";

// Every stage is the same 400×240 "camera": an elevated front view, floor/ground
// line at FLOOR_Y, the qiblah is always "into the screen" (up) unless a scene says
// otherwise with the badge.
export const STAGE = { w: 400, h: 240 };
export const FLOOR_Y = 150;

// Timing — identical for every scene.
export const TIMING = {
  step: 5200, // ms per step at 1×
  act: 0.72, // the animation runs in the first 72% of a step, then holds
  fade: 320, // scene cross-fade between steps (ms)
  speeds: [0.5, 1, 1.5, 2],
};

// Easing (the only curve used): calm ease-in-out, no bounce.
export const ease = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
/** eased 0→1 progress of `t` inside the window [a, b] */
export const seg = (t, a, b) => ease(clamp01((t - a) / (b - a)));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0→1→0, `n` times across t∈[0,1] — for repeated gentle actions */
export const wave = (t, n = 1) => 0.5 - 0.5 * Math.cos(2 * Math.PI * n * t);
/** opacity for something that fades in over [a, a+0.12] */
export const appear = (t, a) => seg(t, a, a + 0.12);
