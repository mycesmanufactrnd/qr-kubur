"""Listen to a narration clip with speech recognition and check it ends where its text ends.

The voice model sometimes keeps going after the sentence: a stray word ("aman"), made-up
words ("which is actor id at…") or a noise/babble tail. None of these shows reliably in the
clip length, so each clip is transcribed with faster-whisper (MIT, local, no account), the
heard words are lined up with the text, and the clip is rejected when

  - any word is heard after the text's last word, or
  - sound continues well after the text's last word (noise tail).

Used by generate.py --verify (pip install faster-whisper).
"""

import re
import unicodedata
from difflib import SequenceMatcher

TAIL_S = 0.7  # this much audible sound after the text's last word → noise tail
LOUD_DB = -38  # louder than this (RMS, 50 ms windows) counts as sound, not silence


def words(text):
    # letters/digits of any script (Malay, English, Arabic); punctuation and dashes dropped.
    # Combining marks (Arabic harakat, e.g. the tanween in ثلاثًا) go first: \w doesn't match
    # them, so they would split one word in two.
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    return re.findall(r"[^\W_]+", text.lower())


def similar(a, b):
    return a == b or SequenceMatcher(None, a, b).ratio() >= 0.6


def audible_after(audio, start_s, rate=16000, win_s=0.05):
    """Seconds of audible (non-silent) sound in the audio after start_s."""
    import numpy as np

    win = int(rate * win_s)
    rest = audio[int(start_s * rate):]
    n = len(rest) // win
    if n == 0:
        return 0.0
    rms = np.sqrt(np.mean(rest[: n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    return float(np.sum(20 * np.log10(rms) > LOUD_DB) * win_s)


class Verifier:
    def __init__(self, device):
        from faster_whisper import WhisperModel

        gpu = device == "cuda"
        self.model = WhisperModel(
            "medium" if gpu else "small",
            device="cuda" if gpu else "cpu",
            compute_type="float16" if gpu else "int8",
        )

    def check(self, path, lang, text):
        from faster_whisper import decode_audio

        audio = decode_audio(str(path), sampling_rate=16000)
        segments, info = self.model.transcribe(
            audio,
            language=lang,
            beam_size=5,
            word_timestamps=True,
            condition_on_previous_text=False,
            vad_filter=False,  # keep noise in: it is what we are looking for
        )
        heard = []  # (word, end time) — a recogniser token can hold several words
        for s in segments:
            for w in s.words or []:
                heard += [(x, w.end) for x in words(w.word)]
        ref = words(text)
        heard_text = " ".join(w for w, _ in heard)

        # where the text ends in what was heard: the last heard word matching one of the
        # text's last three words (allowing for recognition slips)
        end_at, missing_after = None, 0
        for j in range(len(heard) - 1, -1, -1):
            for back, r in enumerate(reversed(ref[-3:])):
                if similar(heard[j][0], r):
                    end_at, missing_after = j, back
                    break
            if end_at is not None:
                break

        problems = []
        if end_at is None:
            problems.append("the text's ending was not heard")
            extra, tail = len(heard), len(audio) / 16000
        else:
            # words the text still had after the matched one may have been heard as slips
            extra = max(0, len(heard) - 1 - end_at - missing_after)
            tail = audible_after(audio, heard[end_at][1] + 0.15)
            if extra:
                problems.append(f"{extra} word(s) after the text: " + " ".join(w for w, _ in heard[-extra:]))
            if tail > TAIL_S:
                problems.append(f"{tail:.1f}s of sound after the text")
        return {
            "ok": not problems,
            "problems": problems,
            "heard": heard_text,
            "score": extra * 2 + max(0.0, tail - 0.5),  # lower is better
        }
