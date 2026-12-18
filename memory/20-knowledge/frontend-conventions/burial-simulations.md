# Burial Guidance step simulations — added 2026-12-07

Folder `src/pages/User/BurialGuidance/`:

- **Route** = `BurialGuidancePage.jsx` (pages.config key `BurialGuidance`). It owns tab + gender
  state and renders `BurialGuidance.jsx` (the written guide, now a controlled component that
  exports `TABS`, `GENDERS`, `forGender`, `isGendered`) with the player in its `beforeGuide` slot.
- **One design system**: `animation/tokens.js` (palette, 400×240 stage, timing, the single
  easing) + `animation/illustrations.jsx` (every SVG piece: stages, covered jenazah, featureless
  figures, table, cloth, grave…). Scenes must not add colours/easings — add a token instead.
  `simulations/scenes.jsx` holds the 4 recurring sets (wash room, shrouding room, prayer hall,
  cemetery).
- **Captions come from TABS**: each step in `simulations/{mandi,kafan,solat,kubur}.jsx` has a
  `ref` = an item's title (or text). `simulations/index.js#findItem` resolves it for the gender;
  an unmatched ref is dropped with a dev `console.warn`. Renaming a guide item therefore needs
  the matching `ref` updated, or the step silently disappears in production.
- **Player** (`components/SimulationPlayer.jsx`): one rAF clock drives scene `k` (0→1 action,
  first 72% of the step) and `t` (seconds), captions and the segmented progress bar; keyed by
  `tab-gender` so switching resets to step 1. Starts paused (play overlay).
- **Modesty rules** (in illustrations.jsx header): deceased always covered, one neutral
  silhouette for both genders, no faces on anyone; female washing always behind the opaque
  screen with the sage sarong. Anything that must show over the screen goes in `WashSet`'s
  `front` prop (labels passed as children render *behind* it).
- **Geometry**: qiblah = into the screen. Hall: viewed from behind the saf, so male head =
  screen-left (imam's left), female = right. Grave: lying on the right side facing qiblah puts
  the head screen-right, matching "head first" when carried in from the left.
- **Data**: `TABS`/`GENDERS`/`forGender`/`isGendered` live in `guideData.js` (plain JS, no React)
  so node scripts can read them; `BurialGuidance.jsx` re-exports them.
- **Narration** (added 2026-12-07; user decision: free + open source only, instructions only —
  Arabic niat/doa never voiced): `narration/narration.js` builds the spoken line (translated
  title + text) and its clip key = FNV-1a of `lang|text`. Clips are pre-made offline with
  Chatterbox Multilingual (MIT; ms/en/ar) via `scripts/burial-narration/` (`npm run
  narration:texts` → `generate.py` → `trim.py`, see its README) into `public/burial-narration/<lang>/<key>.mp3`
  + `manifest.json` (key → length ms). The player plays a clip only if the manifest lists it.
  Voice plays at `VOICE_RATE` 0.9 (pitch kept). A step's motion (`k`) runs for
  max(`step.action` or 72% of 5.2 s, voice length), then holds ~0.7 s — multi-pour steps set
  `action: POUR_MS * passes` (2.5 s per pour). Voice follows pause/speed/jumps, mute is remembered
  (`burialNarrationMuted`). **Pitfall:** Chatterbox sometimes keeps talking after the sentence
  (stray word, made-up words, noise) and clip length doesn't reveal it; `generate.py --verify`
  transcribes each clip (faster-whisper, `verify.py`) and remakes those with sound after the
  text — but it **misses short tails** (Whisper stretches the last word's end timestamp over
  the noise and skips short bursts): on 2026-12-09 every clip passed `--verify`, yet 124/270
  had clicks/babble/hum after the speech. Always run `trim.py` after generating: it finds the
  speech end from the loudness envelope (the -40 dB island under the last word) and
  stream-copies (`-c copy`, lossless) up to 0.2 s past it, then re-transcribes to confirm the
  last word survived. `verify.words()` strips Arabic harakat (Mn) first, since `\w` splits on
  them (ثلاثًا → ثلاث + ا). A manifest missing entries = silent steps (it was once overwritten by overlapping runs;
  generate.py now re-lists clips found on disk). Rejected: MMS-TTS (CC-BY-NC), Piper (no Malay, mostly non-commercial
  voices), Mesolitica models (no stated licence), cloud TTS (user wanted free/open source).
  Changing any caption → re-run both steps; stale clips are pruned.
  **2026-12-18:** the user still heard noise after ~50 clips that passed trim.py (tails
  -40…-56 dB inside its 0.2 s pad). `clean_tails.py` now ends every clip on a fade +
  digital silence (268/270 done; `ar/5dccabcd`, `ar/92ee1205` refused). `en/01d5c479`
  (male mandi step 5) had 8 s of made-up words *at full volume* after the sentence — no
  trim can catch that; found by clip length vs text length, fixed by regenerating.
  Symbols are read badly ("(1.8 m × 0.6 m)" in `en/8abf13ae`).
- Testing: seed `onboardingPermissionsDone=1` (see [[onboarding-tour]] headless pitfall).

Parent: [[index|frontend-conventions/]].
