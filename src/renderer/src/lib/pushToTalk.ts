// Push-to-talk microphone recorder.
//
// Instead of algorithmically detecting speech boundaries (VAD), the user holds
// a key to record. We capture raw mono PCM into a buffer while recording, then
// hand the whole buffer to the local Whisper transcriber on release.
//
// Audio is captured at 16 kHz (the rate Whisper expects) and never leaves the
// device.

export class PushToTalkRecorder {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private processor: ScriptProcessorNode | null = null
  private chunks: Float32Array[] = []
  private recording = false
  private sampleRate = 16000

  // Acquire the mic and wire up the audio graph. Triggers the OS permission
  // prompt on first call.
  async init(): Promise<void> {
    if (this.ctx) return
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    })
    this.ctx = new AudioContext({ sampleRate: this.sampleRate })
    this.sampleRate = this.ctx.sampleRate
    this.source = this.ctx.createMediaStreamSource(this.stream)
    this.processor = this.ctx.createScriptProcessor(4096, 1, 1)
    this.processor.onaudioprocess = (e): void => {
      if (!this.recording) return
      // Copy — the underlying buffer is reused by the audio thread.
      this.chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))
    }
    this.source.connect(this.processor)
    // The processor only fires while connected to a destination. We never write
    // to its output buffer, so the output stays silent (no mic feedback).
    this.processor.connect(this.ctx.destination)
  }

  start(): void {
    this.chunks = []
    this.recording = true
  }

  // Stop recording and return the captured mono PCM (16 kHz).
  stop(): { pcm: Float32Array; sampleRate: number } {
    this.recording = false
    const total = this.chunks.reduce((n, c) => n + c.length, 0)
    const pcm = new Float32Array(total)
    let offset = 0
    for (const c of this.chunks) {
      pcm.set(c, offset)
      offset += c.length
    }
    this.chunks = []
    return { pcm, sampleRate: this.sampleRate }
  }

  get isRecording(): boolean {
    return this.recording
  }

  destroy(): void {
    try {
      this.processor?.disconnect()
      this.source?.disconnect()
      this.stream?.getTracks().forEach((t) => t.stop())
      void this.ctx?.close()
    } finally {
      this.ctx = null
      this.source = null
      this.processor = null
      this.stream = null
      this.recording = false
      this.chunks = []
    }
  }
}
