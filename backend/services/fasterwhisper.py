import json, sys, wave
import numpy as np
from faster_whisper import WhisperModel

# audio.wav is already 16 kHz mono 16-bit, so read it directly (PyAV 19 breaks faster-whisper's loader)
with wave.open(sys.argv[1], "rb") as f:
    audio = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32768

# device="cpu": the default ("auto") picks an NVIDIA GPU even when its CUDA libraries are missing
model = WhisperModel("base.en", device="cpu", compute_type="int8")
segments, info = model.transcribe(audio, word_timestamps=True)

words, segs = [], []
for seg in segments:
    segs.append({"start": round(seg.start, 3), "end": round(seg.end, 3), "text": seg.text.strip()})
    for w in seg.words or []:
        words.append({
            "i": len(words),
            "text": w.word.strip(),
            "start": round(w.start, 3),
            "end": round(w.end, 3),
        })

print(json.dumps({"language": info.language, "words": words, "segments": segs}))
