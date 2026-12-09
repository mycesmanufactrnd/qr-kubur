"""Step 4 of making the Burial Guidance narration (after generate.py): cut the noise the voice
model sometimes leaves after the speech.

    python scripts/burial-narration/trim.py --dry-run   # list clips with sound after their text
    python scripts/burial-narration/trim.py             # trim them and fix manifest.json
    python scripts/burial-narration/trim.py --lang ar   # one language only

Chatterbox sometimes keeps going after the sentence: a burst of babble, a click, a hum.
verify.py (generate.py --verify) misses most of these — faster-whisper stretches the last
word's timestamp over the noise and does not transcribe short bursts. Here the end of the
speech is read from the loudness envelope instead: the stretch of sound holding the text's
last word (located by faster-whisper). If anything audible follows it, the clip is cut
PAD seconds after the speech.

The cut is lossless (mp3 frames are copied, the speech is not re-encoded) and is kept only
if faster-whisper still hears the same last word in the trimmed clip; otherwise the clip is
left as it is and listed for you to listen to. Running it again finds nothing new to trim.

Needs faster-whisper (pip install faster-whisper) and ffmpeg/ffprobe on PATH.
"""

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from generate import MANIFEST, OUT, ROOT, TEXTS, probe_ms, write_manifest
from verify import similar, words

WIN = 0.02  # loudness window, s
SPEECH_DB = -40  # louder than this = speech (or a noise burst)
AUDIBLE_DB = -50  # louder than this after the speech = audible noise tail
JOIN_S = 0.15  # a gap shorter than this inside the last word is a closure, not the end
PAD = 0.2  # silence kept after the speech (consonant decay, natural ending)
MIN_TAIL = 0.1  # trim only if at least this much audible sound follows the speech
FRAME_S = 1152 / 22050  # one mp3 frame: a lossless cut can only end on a frame boundary


def envelope(audio, rate=16000):
    import numpy as np

    win = int(rate * WIN)
    n = len(audio) // win
    rms = np.sqrt(np.mean(audio[: n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(rms)


def islands(db):
    """[start s, end s] of each run of windows louder than SPEECH_DB."""
    out, i = [], 0
    while i < len(db):
        if db[i] > SPEECH_DB:
            j = i
            while j < len(db) and db[j] > SPEECH_DB:
                j += 1
            out.append((i * WIN, j * WIN))
            i = j
        else:
            i += 1
    return out


def hear(model, audio, lang):
    """[(word, start s, end s)] as heard by faster-whisper."""
    segments, _ = model.transcribe(
        audio, language=lang, beam_size=5, word_timestamps=True,
        condition_on_previous_text=False, vad_filter=False,
    )
    return [(x, w.start, w.end) for s in segments for w in s.words or [] for x in words(w.word)]


def last_word(heard, text):
    """Index of the heard word that is the text's last word, or None.

    Same matching as verify.py: the last heard word matching one of the text's last three
    words; if it matched an earlier one, the words after it are taken as recognition slips."""
    ref = words(text)
    for j in range(len(heard) - 1, -1, -1):
        for back, r in enumerate(reversed(ref[-3:])):
            if similar(heard[j][0], r):
                return min(j + back, len(heard) - 1)
    return None


def find_cut(audio, heard, text):
    """(speech end s, cut s) — cut is None when nothing audible follows the speech."""
    j = last_word(heard, text)
    db = envelope(audio)
    isl = islands(db)
    if j is None or not isl:
        return None, None
    w_start, w_end = heard[j][1], heard[j][2]
    # the first island overlapping the last word (its end is often stretched over the noise,
    # so not the last overlapping one); if the word was placed on a quiet stretch, the one before
    k = next((i for i, (s, e) in enumerate(isl) if s < w_end and e > w_start), None)
    if k is None:
        k = max([i for i, (s, _) in enumerate(isl) if s < w_start] or [0])
    end = isl[k][1]
    while k + 1 < len(isl) and isl[k + 1][0] - end < JOIN_S and isl[k + 1][0] < w_end + 0.05:
        k += 1
        end = isl[k][1]

    cut = end + PAD
    burst = next((s for s, _ in isl[k + 1:] if s >= end + JOIN_S), None)
    if burst is not None and burst < cut + FRAME_S:
        cut = max(end + 0.08, burst - FRAME_S)  # the cut may run one frame long
    tail = float((db[int(round(cut / WIN)):] > AUDIBLE_DB).sum() * WIN)
    click = any(s >= cut for s, _ in isl[k + 1:])  # a short burst/click, however brief
    return end, (round(cut, 3) if tail >= MIN_TAIL or click else None)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lang", nargs="*", choices=["ms", "en", "ar"], help="only these languages")
    ap.add_argument("--dry-run", action="store_true", help="only list the clips that would be trimmed")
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
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    done = manifest["clips"]

    trimmed, refused = [], []
    with tempfile.TemporaryDirectory() as tmpdir:
        for n, c in enumerate(clips, 1):
            name, path = f'{c["lang"]}/{c["key"]}', OUT / c["lang"] / f'{c["key"]}.mp3'
            if n % 30 == 0:
                print(f"  checked {n}/{len(clips)}")
            if not path.exists():
                continue
            audio = decode_audio(str(path), sampling_rate=16000)
            heard = hear(model, audio, c["lang"])
            end, cut = find_cut(audio, heard, c["text"])
            length = len(audio) / 16000
            if cut is None or length - cut < MIN_TAIL:
                continue
            note = f"{name}: speech ends {end:.2f}s, clip runs to {length:.2f}s → cut at {cut:.2f}s"
            if args.dry_run:
                print("  " + note)
                trimmed.append(name)
                continue

            tmp = Path(tmpdir) / f'{c["key"]}.mp3'
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-t", f"{cut:.3f}",
                            "-c", "copy", str(tmp)], check=True)
            # keep the cut only if the trimmed clip still ends with the same last word
            before = heard[last_word(heard, c["text"])][0]
            after = hear(model, decode_audio(str(tmp), sampling_rate=16000), c["lang"])
            j = last_word(after, c["text"])
            if j is None or j != len(after) - 1 or not similar(after[j][0], before):
                refused.append(f"{note} — refused: last word heard after cut is "
                               f'"{after[-1][0] if after else ""}", before "{before}"')
                continue
            shutil.copyfile(tmp, path)
            done[name] = probe_ms(path)
            write_manifest(manifest)  # save progress after every clip
            print("  " + note)
            trimmed.append(name)

    verb = "would trim" if args.dry_run else "trimmed"
    print(f"{len(clips)} clips checked, {verb} {len(trimmed)}.")
    if refused:
        print("Left as is (the cut would have touched the speech) — listen to these:")
        for line in refused:
            print("  " + line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
