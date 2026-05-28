// Provider-agnostic seam. v1 ships only Google Gemini, but the assist engine
// depends on this interface, so adding OpenAI/Anthropic/Ollama later is additive.

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface StreamOptions {
  model: string
  messages: ChatMessage[]
  maxTokens: number
  signal?: AbortSignal
}

export interface LLMProvider {
  // Yields response text deltas as they stream in.
  stream(opts: StreamOptions): AsyncIterable<string>
  // Lightweight validation that the configured key/model works.
  validate(model: string): Promise<{ ok: boolean; message: string }>
}
