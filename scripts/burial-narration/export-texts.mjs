// Step 1 of making the Burial Guidance narration: list every sentence to speak.
//
//   npm run narration:texts
//
// Reads the real guide (guideData.js) and simulations, so the list always matches the
// app: one line per step × gender × language (ms, en, ar), deduplicated by clip key.
// Arabic doa/niat lines are not included (see narration/narration.js).
// Output: scripts/burial-narration/texts.json → read by generate.py (step 2).
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const out = path.join(here, "texts.json");
const tmp = path.join(here, ".tmp-export.mjs");

// Bundle the guide + simulations for node. React/lucide stay external; the scenes'
// JSX is only defined here, never rendered.
await build({
  stdin: {
    contents: `
      export { TABS, GENDERS } from "@/pages/User/BurialGuidance/guideData";
      export { getSimulation } from "@/pages/User/BurialGuidance/simulations";
      export { narrationText, clipKey, NARRATION_LANGS } from "@/pages/User/BurialGuidance/narration/narration";
      export { default as ms } from "@/i18n/ms.json";
      export { default as en } from "@/i18n/en.json";
      export { default as ar } from "@/i18n/ar.json";
    `,
    resolveDir: root,
    loader: "js",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  jsx: "automatic",
  loader: { ".js": "jsx", ".jsx": "jsx", ".ts": "ts" },
  alias: { "@": path.join(root, "src") },
  external: ["react", "react/jsx-runtime", "lucide-react"],
  outfile: tmp,
  logLevel: "error",
});

// utils/translations.ts touches browser globals when it loads
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window ??= { addEventListener() {} };

try {
  const m = await import(pathToFileURL(tmp).href);
  const packs = { ms: m.ms, en: m.en, ar: m.ar };
  // same fallback as translate(): language → Malay → the key itself
  const trFor = (lang) => (key) => packs[lang]?.[key] || packs.ms?.[key] || key;

  const clips = new Map();
  let steps = 0;
  for (const tab of m.TABS) {
    for (const { value: gender } of m.GENDERS) {
      const sim = m.getSimulation(tab, gender);
      for (const step of sim?.steps ?? []) {
        steps += 1;
        for (const lang of m.NARRATION_LANGS) {
          const text = m.narrationText(step.item, trFor(lang));
          if (!text) continue;
          const key = m.clipKey(lang, text);
          if (!clips.has(`${lang}/${key}`)) clips.set(`${lang}/${key}`, { lang, key, text });
        }
      }
    }
  }

  const list = [...clips.values()].sort((a, b) => (a.lang + a.key).localeCompare(b.lang + b.key));
  fs.writeFileSync(out, `${JSON.stringify({ clips: list }, null, 2)}\n`);
  const chars = list.reduce((n, c) => n + c.text.length, 0);
  const byLang = Object.fromEntries(m.NARRATION_LANGS.map((l) => [l, list.filter((c) => c.lang === l).length]));
  console.log(`${steps} steps → ${list.length} unique clips ${JSON.stringify(byLang)}, ${chars} characters`);
  console.log(`wrote ${path.relative(root, out)}`);
} finally {
  fs.rmSync(tmp, { force: true });
}
