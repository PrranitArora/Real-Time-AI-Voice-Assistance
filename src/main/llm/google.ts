import { GoogleGenerativeAI, type Content } from '@google/generative-ai'
import type { ChatMessage, LLMProvider, StreamOptions } from './provider'
import { getSecret } from '../storage/secrets'

function client(): GoogleGenerativeAI {
  const apiKey = getSecret('google')
  if (!apiKey) throw new Error('No Google Gemini API key configured.')
  return new GoogleGenerativeAI(apiKey)
}

// Gemini separates the system prompt from the turn history, and uses the role
// name "model" instead of "assistant". Map our provider-agnostic messages.
function toGemini(messages: ChatMessage[]): { system: string; contents: Content[] } {
  const system = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n')
  const contents: Content[] = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }))
  return { system, contents }
}

export const googleProvider: LLMProvider = {
  async *stream(opts: StreamOptions): AsyncIterable<string> {
    const { system, contents } = toGemini(opts.messages)
    const model = client().getGenerativeModel({
      model: opts.model,
      systemInstruction: system || undefined,
      generationConfig: { maxOutputTokens: opts.maxTokens, temperature: 0.4 }
    })
    const result = await model.generateContentStream(
      { contents },
      { signal: opts.signal }
    )
    for await (const chunk of result.stream) {
      const text = chunk.text()
      if (text) yield text
    }
  },

  async validate(model: string): Promise<{ ok: boolean; message: string }> {
    try {
      const m = client().getGenerativeModel({ model })
      await m.generateContent('ping')
      return { ok: true, message: 'Key and model verified.' }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      return { ok: false, message }
    }
  }
}
