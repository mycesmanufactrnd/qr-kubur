# Burial Guidance narration

Voice clips for the step simulations on `/BurialGuidance`. Everything here is free and
open source and runs on your own computer — no account, no API key, nothing uploaded.

| Piece | Licence |
|---|---|
| [Chatterbox Multilingual](https://huggingface.co/ResembleAI/chatterbox) (Resemble AI) — the voice model, Malay/English/Arabic | MIT |
| ffmpeg — mp3 encoding | LGPL/GPL |
| esbuild — reads the guide for the text list (already installed with Vite) | MIT |

Only the instruction text is spoken (step title + instruction, in the app language).
Arabic niat/doa lines are **never** voiced — a machine voice mispronounces them.

## Make or update the clips

```bash
# 1. list every sentence to speak (re-run whenever guide text changes)
npm run narration:texts

# 2. one-time setup: a Python 3.11 venv (newer Pythons may fail on the model's pinned deps).
#    uv (free, open source; ships with Laragon's Python) downloads 3.11 by itself.
uv venv --python 3.11 .venv-tts
.venv-tts\Scripts\activate
uv pip install chatterbox-tts
python -c "import torch; print(torch.__version__, torch.cuda.is_available())"
#    False = CPU-only PyTorch (works, slowly). For an NVIDIA GPU, reinstall the CUDA build of
#    the SAME version it printed, e.g. 2.6.0:
#    uv pip install --reinstall torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124

# 3. generate (only missing clips; progress is saved after every clip)
python scripts/burial-narration/generate.py
```

Options: `--lang ms` (one language), `--force` (remake all), `--voice narrator.wav`
(~10 s recording of your narrator; the same voice is used for all three languages),
`--exaggeration 0.45` / `--cfg 0.5` (delivery: more/less expressive, pacing),
`--verify` (see below), `--device cuda` (NVIDIA GPU — much faster than CPU).

**Check the clips end with their text.** The voice model sometimes keeps talking after the
sentence: a stray word, made-up words or noise. `--verify` listens to every clip with
speech recognition ([faster-whisper](https://github.com/SYSTRAN/faster-whisper), MIT, local)
and remakes any clip with sound after its text, keeping the best of up to 5 takes:

```bash
pip install faster-whisper
python scripts/burial-narration/generate.py --verify
```

**Then trim the tails.** `--verify` misses short noise after the speech (a click, a burst of
babble, a hum): the recogniser stretches the last word's timestamp over it and doesn't
transcribe short bursts. `trim.py` finds where the speech really ends from the loudness and
cuts anything audible after it. The cut is lossless (no re-encoding) and is kept only if
the clip still ends with its last word; it also fixes the lengths in `manifest.json`.
Running it again finds nothing new.

```bash
python scripts/burial-narration/trim.py --dry-run   # list what would be cut
python scripts/burial-narration/trim.py             # cut it
```

**Finally, end every clip on silence.** trim.py keeps 0.2 s after the speech and only
cuts sound above -50 dB, so quiet babble or hum (-40…-56 dB) can stay, and it is clearly
audible on a phone. `clean_tails.py` rebuilds each clip as: speech, a 0.1 s fade-out,
0.3 s of digital silence (one re-encode, same settings), and keeps it only if the last
word is still heard. Already-cleaned clips are listed under `cleaned` in manifest.json
and skipped.

```bash
python scripts/burial-narration/clean_tails.py --dry-run
python scripts/burial-narration/clean_tails.py              # or --only en/01d5c479
```

Babble *inside* the speech (made-up words after the sentence, at full volume) can't be
cut — compare each clip's length with its text (a clip far longer than its characters ÷
the language's median rate) and remake it: delete the mp3 and its manifest entry, then run
`generate.py --lang <lang>` (it only makes missing clips).

Run only one generator at a time: two runs at once overwrite each other's `manifest.json`.

Output goes to `public/burial-narration/<lang>/<key>.mp3` + `manifest.json` — commit
those so the web build and the Android app ship them. The key is a hash of language +
text: when a caption changes, step 1 gives it a new key, step 3 makes the new clip and
removes the stale one. A step without a clip just plays silently.

**Before release, listen to the Malay and Arabic clips** — pronunciation of religious
terms (jenazah, kafan, takbir, qiblah…) should be checked by someone who knows them.
