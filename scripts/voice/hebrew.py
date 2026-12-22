#!/usr/bin/env python3
"""
Speaks Hebrew clips in Luna's voice (run by generate.py, in its own venv).

  Voice  BlueV3 (offline, ONNX). luna-he.json is Luna's English voice, made
         from a Kokoro recording, so she is one character in both languages.
  Check  Each take is transcribed back with a Hebrew speech recogniser. A
         take that doesn't match its text is redone; the best one is kept and
         anything still off is reported for a person to listen to.

Usage: hebrew.py <clips.json> <out-dir>   → <out-dir>/<key>.wav, 24 kHz
"""
import json
import re
import sys
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from blue_onnx import BlueTTS
from faster_whisper import WhisperModel

HERE = Path(__file__).resolve().parent
CACHE = HERE.parents[1] / ".cache" / "voice"
SR = 24_000
SEEDS = (7, 11, 23, 42)


def letters(s: str) -> str:
    return re.sub(r"[^א-ת]", "", s)


def distance(a: str, b: str) -> int:
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b, 1):
            new.append(min(row[j] + 1, new[-1] + 1, row[j - 1] + (x != y)))
        row = new
    return row[-1]


def main() -> None:
    clips = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2])
    tts = BlueTTS(onnx_dir=str(CACHE / "bluev3" / "onnx"), style_json=str(HERE / "luna-he.json"))
    asr = WhisperModel(str(CACHE / "whisper-he"), device="cpu", compute_type="int8")
    doubtful = []
    for i, c in enumerate(clips, 1):
        want = letters(c["text"])
        best = None
        for seed in SEEDS:
            np.random.seed(seed)
            audio, sr = tts.synthesize(c["text"], lang="he")
            audio = np.asarray(audio, dtype=np.float32).ravel()
            heard = "".join(s.text for s in asr.transcribe(librosa.resample(audio, orig_sr=sr, target_sr=16_000), language="he", beam_size=5)[0])
            errors = distance(want, letters(heard))
            if best is None or errors < best[0]:
                best = (errors, heard.strip(), audio, sr)
            if errors == 0:
                break
        errors, heard, audio, sr = best
        sf.write(out / f"{c['key']}.wav", librosa.resample(audio, orig_sr=sr, target_sr=SR), SR)
        if errors:
            doubtful.append(f"  {errors}  {c['text']}\n     heard: {heard}")
        if i % 25 == 0:
            print(f"  {i}/{len(clips)} Hebrew clips…", flush=True)
    print(f"{len(clips) - len(doubtful)}/{len(clips)} Hebrew clips transcribe back exactly.")
    if doubtful:
        print("Listen to these:\n" + "\n".join(doubtful))


if __name__ == "__main__":
    main()
