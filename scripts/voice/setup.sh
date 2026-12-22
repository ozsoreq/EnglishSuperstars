#!/usr/bin/env bash
# One-time setup for the voice generator (everything lands in .cache/voice).
#  - Kokoro-82M (Apache-2.0) fp16 ONNX weights, from the npm package kokoro-fp16-shards
#  - Kokoro voice styles, from the npm package kokoro-local-runtime
#  - A Python venv with kokoro-onnx (tokenizer + bundled espeak-ng) and soundfile
#  - BlueV3 (Hebrew voice, ~1.7 GB) and a Hebrew recogniser that checks it, from
#    Hugging Face, in a second venv (needs Python 3.12+ and huggingface.co)
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
dir="$root/.cache/voice"
mkdir -p "$dir"
cd "$dir"

if [ ! -f kokoro-fp16.onnx ]; then
  npm pack kokoro-fp16-shards@1.0.4 --silent >/dev/null
  mkdir -p shards && tar -xzf kokoro-fp16-shards-*.tgz -C shards
  cat shards/package/kokoro-fp16.part{0..9}.bin > kokoro-fp16.onnx
  rm -rf shards kokoro-fp16-shards-*.tgz
fi

if [ ! -d voices ]; then
  npm pack kokoro-local-runtime@0.1.0 --silent >/dev/null
  mkdir -p rt && tar -xzf kokoro-local-runtime-*.tgz -C rt
  mv rt/package/voices voices
  rm -rf rt kokoro-local-runtime-*.tgz
fi

if [ ! -x venv/bin/python ]; then
  python3 -m venv venv
fi
venv/bin/pip install -q "kokoro-onnx==0.6.1" "soundfile>=0.13" numpy onnx

# Expose Kokoro's per-phoneme durations as a second output, so the generator
# can cut the audio Kokoro invents for the start/end padding tokens (that is
# where the stray "a-" in "a-blue" came from).
if [ ! -f kokoro-fp16-dur.onnx ]; then
  venv/bin/python - <<'PY'
import onnx
from onnx import helper, shape_inference
m = onnx.load("kokoro-fp16.onnx")
name = "/encoder/Clip_output_0"
info = {v.name: v for v in shape_inference.infer_shapes(m).graph.value_info}
m.graph.output.append(helper.make_tensor_value_info(name, info[name].type.tensor_type.elem_type, None))
onnx.save(m, "kokoro-fp16-dur.onnx")
PY
fi
if [ ! -x blue/bin/python ]; then
  python3 -m venv blue
fi
blue/bin/pip install -q "blue-onnx==3.1.0" "faster-whisper>=1.2" librosa
# Pinned: luna-he.json only works with this release of the model.
HF_HUB_DISABLE_XET=1 blue/bin/python - <<'PY'
from huggingface_hub import snapshot_download
snapshot_download("notmax123/BlueV3-onnx", revision="e9fbcd90b01e0f265c176ce00533bb14fc329944",
                  allow_patterns=["onnx/*", "frontend/renikud/*", "LICENSE*"], local_dir="bluev3")
snapshot_download("ivrit-ai/whisper-large-v3-turbo-ct2", local_dir="whisper-he")
PY
echo "Voice generator ready in .cache/voice"
