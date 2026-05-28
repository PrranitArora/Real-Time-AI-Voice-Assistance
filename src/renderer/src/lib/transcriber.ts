import { env, pipeline } from '@huggingface/transformers'

// Local, on-device Whisper via transformers.js (WASM/WebGPU). Audio never
// leaves the machine. The model is downloaded once on first use and cached.

// Load the ONNX Runtime WASM from our bundled copy (public/ort) instead of the
// default CDN — the app's CSP blocks remote scripts, and local-first is the
// whole point. Single-threaded avoids the cross-origin-isolation (SharedArray-
// Buffer) requirement that the threaded build otherwise needs.
const wasmBackend = env.backends?.onnx?.wasm
if (wasmBackend) {
  wasmBackend.wasmPaths = new URL('ort/', window.location.href).href
  wasmBackend.numThreads = 1
}

type AsrFn = (
  audio: Float32Array,
  opts?: Record<string, unknown>
) => Promise<{ text: string } | Array<{ text: string }>>

// The transformers.js `pipeline` overloads produce a union too large for tsc to
// represent, so we call it through a narrowly-typed reference.
const createPipeline = pipeline as unknown as (
  task: string,
  model: string,
  opts?: Record<string, unknown>
) => Promise<AsrFn>

let asrPromise: Promise<AsrFn> | null = null

const MODEL_ID = 'Xenova/whisper-base.en'

export function loadTranscriber(
  onProgress?: (p: { status: string; progress?: number }) => void
): Promise<AsrFn> {
  if (!asrPromise) {
    asrPromise = createPipeline('automatic-speech-recognition', MODEL_ID, {
      progress_callback: (p: unknown) => {
        const item = p as { status?: string; progress?: number }
        onProgress?.({ status: item.status ?? 'loading', progress: item.progress })
      }
    })
  }
  return asrPromise
}

// `audio` is mono Float32 PCM at 16 kHz (what the VAD emits).
export async function transcribe(audio: Float32Array): Promise<string> {
  const asr = await loadTranscriber()
  // whisper-base.en is English-only; passing `language`/`task` is rejected.
  const out = await asr(audio, { chunk_length_s: 30 })
  const text = Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text
  return (text ?? '').trim()
}
