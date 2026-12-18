"""Step 5 (after trim.py): end every clip on true silence.

    python scripts/burial-narration/clean_tails.py --dry-run   # list what would change
    python scripts/burial-narration/clean_tails.py             # rewrite the clips
    python scripts/burial-narration/clean_tails.py --lang en   # one language only

trim.py only cuts sound louder than -50 dB and keeps 0.2 s after the speech (a lossless
cut, so whatever quiet babble or hum is in that stretch stays). On 2026-12-18 the user
still heard noise at the end of ~50 clips that all passed trim.py: the tails were
-40…-56 dB, quiet on a meter but clearly audible on a phone at full volume.

Here the clip is rebuilt instead: the speech up to its end (same detection as trim.py:
the loud stretch holding the text's last word, located by faster-whisper), a short
fade-out, then digital silence. That re-encodes once (same settings as generate.py), so
nothing at all is left after the speech. The new clip is kept only if faster-whisper
still hears the same last word at its end; otherwise the old clip stays and is listed.

Clips that already end this way are skipped (it writes a marker in manifest.json under
"cleaned"), so running it again changes nothing.
"""

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from generate import MANIFEST, OUT, TEXTS, probe_ms, write_manifest
from trim import find_cut, hear, last_word
from verify import similar

KEEP = 0.10  # s of sound kept past the speech end (consonant decay), faded out to zero
SILENCE = 0.30  # s of digital silence after the fade (natural pause before the next step)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lang", nargs="*", choices=["ms", "en", "ar"], help="only these languages")
    ap.add_argument("--only", nargs="*", help="only these clips, e.g. en/73509ccc")
    ap.add_argument("--dry-run", action="store_true", help="only list what would change")
    ap.add_argument("--device", help="cuda | cpu (default: cuda if available)")
    args = ap.parse_args()

    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        print("ffmpeg/ffprobe were not found on PATH.")
        return 1
    import ctranslate2
    from faster_whisper import WhisperModel, decode_audio

    device = args.device or ("cuda" if ctranslate2.get_cuda_device_count() else "cpu")
    gpu = device == "cuda"
    print(f"Loading speech recognition (faster-whisper) on {device} …")
    model = WhisperModel("medium" if gpu else "small", device=device,
                         compute_type="float16" if gpu else "int8")

    clips = json.loads(TEXTS.read_text(encoding="utf-8"))["clips"]
    if args.lang:
        clips = [c for c in clips if c["lang"] in args.lang]
    if args.only:
        clips = [c for c in clips if f'{c["lang"]}/{c["key"]}' in args.only]
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    cleaned = manifest.setdefault("cleaned", [])

    changed, refused = [], []
    with tempfile.TemporaryDirectory() as tmpdir:
        for n, c in enumerate(clips, 1):
            name, path = f'{c["lang"]}/{c["key"]}', OUT / c["lang"] / f'{c["key"]}.mp3'
            if n % 30 == 0:
                print(f"  checked {n}/{len(clips)}")
            if not path.exists() or name in cleaned:
                continue
            audio = decode_audio(str(path), sampling_rate=16000)
            heard = hear(model, audio, c["lang"])
            end, _ = find_cut(audio, heard, c["text"])
            length = len(audio) / 16000
            if end is None:
                refused.append(f"{name}: last word not found — listen to it")
                continue
            note = f"{name}: speech ends {end:.2f}s of {length:.2f}s"
            if args.dry_run:
                print("  " + note)
                changed.append(name)
                continue

            tmp = Path(tmpdir) / f'{c["key"]}.mp3'
            stop = end + KEEP
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(path),
                 "-af", f"atrim=0:{stop:.3f},afade=t=out:st={end:.3f}:d={KEEP:.3f},"
                        f"apad=pad_dur={SILENCE:.3f}",
                 "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", "32k", str(tmp)],
                check=True,
            )
            # keep it only if the clip still ends with the same last word
            before = heard[last_word(heard, c["text"])][0]
            after = hear(model, decode_audio(str(tmp), sampling_rate=16000), c["lang"])
            j = last_word(after, c["text"])
            if j is None or j != len(after) - 1 or not similar(after[j][0], before):
                refused.append(f'{note} — kept the old clip: heard "{after[-1][0] if after else ""}" '
                               f'at the end, before "{before}"')
                continue
            shutil.copyfile(tmp, path)
            manifest["clips"][name] = probe_ms(path)
            cleaned.append(name)
            write_manifest(manifest)  # save progress after every clip
            print("  " + note)
            changed.append(name)

    verb = "would rewrite" if args.dry_run else "rewrote"
    print(f"{len(clips)} clips checked, {verb} {len(changed)}.")
    if refused:
        print("Not changed — listen to these:")
        for line in refused:
            print("  " + line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
