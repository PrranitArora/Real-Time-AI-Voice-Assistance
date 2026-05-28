import { randomUUID } from 'node:crypto'
import type { WebContents } from 'electron'
import type { AssistSuggestion } from '@shared/types'
import { IPC } from '@shared/ipc'
import { googleProvider } from '../llm/google'
import {
  getProfile,
  getSettings,
  recentTranscript,
  saveSuggestion
} from '../storage/db'
import { buildMessages } from './PromptingInstructions'

// Tracks in-flight assist requests so a new question can cancel a stale one.
const inflight = new Map<string, AbortController>()

export async function runAssist(
  target: WebContents,
  sessionId: string,
  questionText: string
): Promise<string> {
  const requestId = randomUUID()
  const controller = new AbortController()
  inflight.set(requestId, controller)

  const settings = getSettings()
  const profile = settings.activeProfileId
    ? getProfile(settings.activeProfileId)
    : null
  const recent = recentTranscript(sessionId)
  const messages = buildMessages(questionText, profile, recent, settings.assistFormat)

  // Run the stream without blocking the IPC handler's reply.
  void (async () => {
    let content = ''
    try {
      for await (const delta of googleProvider.stream({
        model: settings.model,
        messages,
        maxTokens: settings.maxAnswerTokens,
        signal: controller.signal
      })) {
        content += delta
        if (!target.isDestroyed()) {
          target.send(IPC.assistDelta, { requestId, delta })
        }
      }
      const suggestion: AssistSuggestion = {
        id: requestId,
        sessionId,
        ts: Date.now(),
        questionText,
        format: settings.assistFormat,
        content
      }
      saveSuggestion(suggestion)
      if (!target.isDestroyed()) target.send(IPC.assistDone, { requestId, suggestion })
    } catch (err) {
      if (controller.signal.aborted) return
      const message = err instanceof Error ? err.message : String(err)
      if (!target.isDestroyed()) target.send(IPC.assistError, { requestId, message })
    } finally {
      inflight.delete(requestId)
    }
  })()

  return requestId
}

export function cancelAllAssist(): void {
  for (const c of inflight.values()) c.abort()
  inflight.clear()
}
