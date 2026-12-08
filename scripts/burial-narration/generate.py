"""Step 2 of making the Burial Guidance narration: speak every line with an open-source
voice model, on your own computer.

    python scripts/burial-narration/generate.py            # make missing clips
    python scripts/burial-narration/generate.py --voice my_voice.wav   # your narrator's voice
    python scripts/burial-narration/generate.py --lang ms  # one language only
    python scripts/burial-narration/generate.py --force    # remake everything
    python scripts/burial-narration/generate.py --fix-long # remake clips with noise after the speech
    python scripts/burial-narration/generate.py --verify   # listen to every clip (speech recognition)
                                                           # and remake any with extra words/noise
                                                           # after the text (pip install faster-whisper)

Model: Chatterbox Multilingual (Resemble AI, MIT licence) — one model for Malay (ms),
English (en) and Arabic (ar), natural intonation. Runs locally: no account, no API key,
nothing is uploaded. Outputs carry Chatterbox's built-in inaudible watermark.
Encoding: ffmpeg (must be on PATH).

Reads  scripts/burial-narration/texts.json   (npm run narration:texts)
Writes public/burial-narration/<lang>/<key>.mp3 and public/burial-narration/manifest.json
(the app plays a clip only if the manifest lists it, using the length stored there).
"""

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TEXTS = ROOT / "scripts" / "burial-narration" / "texts.json"
OUT = ROOT / "public" / "burial-narration"
MANIFEST = OUT / "manifest.json"

# Typical speaking rate of this model, in characters per second (measured on the clips).
# A clip much longer than its text needs has the model's babble/noise after the speech.
RATES = {"ms": 15.7, "en": 17.5, "ar": 11.5}
MAX_TRIES = 5


def too_long(lang, text, ms):
    return ms > 1.6 * len(text) / RATES.get(lang, 15) * 1000 + 800


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--voice", help="optional ~10 s reference .wav of the narrator's voice (used for every language)")
    ap.add_argument("--lang", nargs="*", choices=["ms", "en", "ar"], help="only these languages")
    ap.add_argument("--force", action="store_true", help="regenerate clips that already exist")
    ap.add_argument("--fix-long", action="store_true", help="remake clips that run far longer than their text (noise after the speech)")
    ap.add_argument("--verify", action="store_true", help="check every clip ends with its text (faster-whisper); remake those that don't")
    ap.add_argument("--device", help="cuda | mps | cpu (default: best available)")
    # calm, instructional delivery: a little expression, steady pacing
    ap.add_argument("--exaggeration", type=float, default=0.45, help="expressiveness 0–1 (default 0.45)")
    ap.add_argument("--cfg", type=float, default=0.5, help="pacing / adherence (default 0.5)")
    args = ap.parse_args()

    if not TEXTS.exists():
        print(f"Missing {TEXTS.relative_to(ROOT)} — run `npm run narration:texts` first.")
        return 1
    if not shutil.which("ffmpeg"):
        print("ffmpeg was not found on PATH.")
        return 1

    clips = json.loads(TEXTS.read_text(encoding="utf-8"))["clips"]
    if args.lang:
        clips = [c for c in clips if c["lang"] in args.lang]

    manifest = {"clips": {}}
    if MANIFEST.exists():
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    done = manifest.setdefault("clips", {})

    # The manifest must match the files: a clip on disk but missing from it is re-listed, and
    # a listed length that differs from the file's (an older take) is corrected. The player
    # times each step from these lengths.
    for c in json.loads(TEXTS.read_text(encoding="utf-8"))["clips"]:
        name, path = f'{c["lang"]}/{c["key"]}', OUT / c["lang"] / f'{c["key"]}.mp3'
        if path.exists() and not args.force:
            ms = probe_ms(path)
            if ms and abs(done.get(name, -10_000) - ms) > 150:
                done[name] = ms
    write_manifest(manifest)

    todo = [
        c for c in clips
        if args.force
        or f'{c["lang"]}/{c["key"]}' not in done
        or not (OUT / c["lang"] / f'{c["key"]}.mp3').exists()
        or (args.fix_long and too_long(c["lang"], c["text"], done[f'{c["lang"]}/{c["key"]}']))
    ]

    import torch

    device = args.device or (
        "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
    )

    verifier = None
    if args.verify:
        from verify import Verifier

        print("Loading speech recognition (faster-whisper) to check the clips …")
        verifier = Verifier(device)
        queued = {(c["lang"], c["key"]) for c in todo}
        for n, c in enumerate(clips, 1):
            if (c["lang"], c["key"]) in queued:
                continue
            r = verifier.check(OUT / c["lang"] / f'{c["key"]}.mp3', c["lang"], c["text"])
            if not r["ok"]:
                print(f'  {c["lang"]}/{c["key"]}: {"; ".join(r["problems"])} — will remake')
                todo.append(c)
            if n % 30 == 0:
                print(f"  checked {n}/{len(clips)}")

    print(f"{len(clips)} clips listed, {len(todo)} to generate.")
    if not todo:
        prune(json.loads(TEXTS.read_text(encoding="utf-8"))["clips"], done)
        write_manifest(manifest)
        return 0

    import torchaudio as ta
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    print(f"Loading Chatterbox Multilingual on {device} …")
    model = ChatterboxMultilingualTTS.from_pretrained(device=device)

    still_bad = []
    with tempfile.TemporaryDirectory() as tmpdir:
        for n, clip in enumerate(todo, 1):
            lang, key, text = clip["lang"], clip["key"], clip["text"]
            target = OUT / lang / f"{key}.mp3"
            target.parent.mkdir(parents=True, exist_ok=True)
            print(f"[{n}/{len(todo)}] {lang} {key}  {text[:70]}{'…' if len(text) > 70 else ''}")

            # The model sometimes keeps talking after the sentence (stray words, babble, noise):
            # retry, and keep the best take — the first clean one, else the least bad.
            best = None  # (score, mp3 path, length ms)
            for attempt in range(1, MAX_TRIES + 1):
                wav = model.generate(
                    text,
                    language_id=lang,
                    audio_prompt_path=args.voice,
                    exaggeration=args.exaggeration,
                    cfg_weight=args.cfg,
                )
                length = round(wav.shape[-1] / model.sr * 1000)
                mp3 = Path(tmpdir) / f"{key}-{attempt}.mp3"
                encode(ta, wav, model.sr, mp3)
                problems = ["too long for its text"] if too_long(lang, text, length) else []
                score = 99 if problems else 0
                if verifier:
                    r = verifier.check(mp3, lang, text)
                    problems += r["problems"]
                    score += r["score"]
                if best is None or score < best[0]:
                    best = (score, mp3, length)
                if not problems:
                    break
                print(f"    take {attempt}: {'; '.join(problems)} — retrying")
            else:
                still_bad.append(f"{lang}/{key}")
            shutil.copyfile(best[1], target)
            done[f"{lang}/{key}"] = best[2]
            write_manifest(manifest)  # save progress after every clip

    prune(json.loads(TEXTS.read_text(encoding="utf-8"))["clips"], done)
    write_manifest(manifest)
    print(f"Done. {len(done)} clips in {OUT.relative_to(ROOT)}")
    if still_bad:
        print(f"No clean take after {MAX_TRIES} tries (kept the best one), listen to these:")
        for name in still_bad:
            print(f"  public/burial-narration/{name}.mp3")
    return 0


def encode(ta, wav, sr, target):
    """Mono, gentle loudness normalisation, small mp3 (32 kbps / 22 kHz is still clear speech)."""
    raw = target.with_suffix(".wav")
    ta.save(str(raw), wav, sr)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw),
         "-af", "loudnorm=I=-18:TP=-2:LRA=11", "-ac", "1", "-ar", "22050",
         "-codec:a", "libmp3lame", "-b:a", "32k", str(target)],
        check=True,
    )
    raw.unlink(missing_ok=True)


def prune(all_clips, done):
    """Drop clips whose caption no longer exists (the text changed or the step was removed)."""
    keep = {f'{c["lang"]}/{c["key"]}' for c in all_clips}
    for stale in [k for k in done if k not in keep]:
        del done[stale]
        lang, key = stale.split("/", 1)
        (OUT / lang / f"{key}.mp3").unlink(missing_ok=True)
        print(f"removed stale clip {stale}")


def probe_ms(path):
    """Length of an mp3 in ms (ffprobe), or None if it can't be read."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True,
    )
    try:
        return round(float(out.stdout.strip()) * 1000)
    except ValueError:
        return None


def write_manifest(manifest):
    OUT.mkdir(parents=True, exist_ok=True)
    # sort IN PLACE: main() keeps a reference to this dict (`done`); replacing it with a new
    # dict would silently drop every clip recorded after the first save
    clips = manifest["clips"]
    ordered = sorted(clips.items())
    clips.clear()
    clips.update(ordered)
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
