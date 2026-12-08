// Voice narration for the Burial Guidance simulations.
//
// What is spoken: the step's own guide text (title + instruction), translated into the
// app language. Arabic lines (niat, doa) and their meanings are NEVER spoken — a
// machine voice would mispronounce them; they stay on screen to be read.
//
// The clips are made offline with an open-source TTS model (scripts/burial-narration/)
// and shipped in public/burial-narration/<lang>/<key>.mp3, listed with their length in
// public/burial-narration/manifest.json. The clip name is a hash of language + text, so
// editing a caption simply needs a new clip; a step with no clip just plays silently.
//
// Plain JS (no React, no app imports) — the export script reuses it in node.

export const NARRATION_LANGS = ["ms", "en", "ar"];
const BASE = "/burial-narration";

/** FNV-1a 32-bit hash → 8 hex chars. Stable across node and browsers. */
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/**
 * The sentence spoken for a guide item. `tr` translates a key into the target language
 * (the app's translate(), or a per-language lookup in the export script).
 */
export function narrationText(item, tr) {
  if (!item) return "";
  return [item.title, item.text]
    .filter(Boolean)
    .map((key) => String(tr(key)).trim())
    .filter(Boolean)
    .map((s) => (/[.!?؟:،]$/.test(s) ? s : `${s}.`))
    .join(" ");
}

export const clipKey = (lang, text) => fnv1a(`${lang}|${text}`);
export const clipUrl = (lang, key) => `${BASE}/${lang}/${key}.mp3`;

let manifestPromise = null;
/** { clips: { "<lang>/<key>": durationMs } } — empty when no clips are shipped yet. */
export function loadNarrationManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch(`${BASE}/manifest.json`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : { clips: {} }))
      .catch(() => ({ clips: {} }))
      .then((m) => ({ clips: m?.clips ?? {} }));
  }
  return manifestPromise;
}
