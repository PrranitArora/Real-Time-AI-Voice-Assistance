import { useCallback, useEffect, useRef, useState } from 'react'
import { randomId } from '../lib/id'
import type { TranscriptLine } from '@shared/types'
import { useStore } from '../store/useStore'
import { PushToTalkRecorder } from '../lib/pushToTalk'
import { loadTranscriber, transcribe } from '../lib/transcriber'
import SuggestionHUD from '../components/SuggestionHUD'

// Ignore sub-100ms blips so a stray key tap doesn't fire a request.
const MIN_SAMPLES = 1600

export default function LiveAssist(): JSX.Element {
  const session = useStore((s) => s.session)
  const addTranscript = useStore((s) => s.addTranscript)
  const upsertSuggestion = useStore((s) => s.upsertSuggestion)
  const assistFormat = useStore((s) => s.settings.assistFormat)
  const keyStatus = useStore((s) => s.keyStatus)

  const [recording, setRecording] = useState(false)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState('')

  const recorderRef = useRef<PushToTalkRecorder | null>(null)
  const recordingRef = useRef(false) // avoids stale closures in key handlers

  const triggerAssist = useCallback(
    async (questionText: string, sessionId: string) => {
      if (keyStatus !== 'present') {
        setStatus('Add your Google Gemini key in Settings to get suggestions.')
        return
      }
      const { requestId } = await window.api.requestAssist({ sessionId, questionText })
      upsertSuggestion({
        requestId,
        questionText,
        format: assistFormat,
        content: '',
        streaming: true
      })
    },
    [keyStatus, assistFormat, upsertSuggestion]
  )

  const handleRecording = useCallback(
    async (sessionId: string, pcm: Float32Array) => {
      if (pcm.length < MIN_SAMPLES) {
        setStatus('Too short — hold ` while you speak.')
        return
      }
      setStatus('Transcribing…')
      try {
        const text = await transcribe(pcm)
        if (!text) {
          setStatus('Didn’t catch that. Hold ` and try again.')
          return
        }
        const line: TranscriptLine = {
          id: randomId(),
          sessionId,
          ts: Date.now(),
          speaker: 'other',
          text,
          isQuestion: true
        }
        addTranscript(line)
        await window.api.appendTranscript(line)
        await triggerAssist(text, sessionId)
        setStatus('Ready. Hold ` to talk.')
      } catch (err) {
        setStatus(`Transcription error: ${String(err)}`)
      }
    },
    [addTranscript, triggerAssist]
  )

  const beginTalk = useCallback(() => {
    if (!session || !ready || recordingRef.current || !recorderRef.current) return
    recorderRef.current.start()
    recordingRef.current = true
    setRecording(true)
    setStatus('Listening… release ` to send.')
  }, [session, ready])

  const endTalk = useCallback(() => {
    if (!recordingRef.current || !recorderRef.current || !session) return
    recordingRef.current = false
    setRecording(false)
    const { pcm } = recorderRef.current.stop()
    void handleRecording(session.id, pcm)
  }, [session, handleRecording])

  // Acquire the mic + load the local speech model whenever a session is active.
  useEffect(() => {
    if (!session) {
      setStatus('')
      return
    }
    let cancelled = false
    const rec = new PushToTalkRecorder()
    setReady(false)
    setStatus('Loading mic + local speech model… (first run downloads it)')
    void (async () => {
      try {
        await rec.init()
        if (cancelled) return rec.destroy()
        recorderRef.current = rec
        await loadTranscriber((p) => {
          if (!cancelled)
            setStatus(
              `Model: ${p.status}${p.progress ? ` ${Math.round(p.progress)}%` : ''}`
            )
        })
        if (cancelled) return
        setReady(true)
        setStatus('Ready. Hold ` to talk.')
      } catch (err) {
        if (!cancelled) setStatus(`Could not start microphone: ${String(err)}`)
      }
    })()
    return () => {
      cancelled = true
      rec.destroy()
      recorderRef.current = null
      recordingRef.current = false
      setReady(false)
      setRecording(false)
    }
  }, [session?.id])

  // Push-to-talk key binding: hold ` / ~ (Backquote) to record.
  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      // Plain ` records; Shift+` ( ~ ) is reserved for tab navigation.
      if (e.code !== 'Backquote' || e.shiftKey || e.repeat) return
      e.preventDefault()
      beginTalk()
    }
    const up = (e: KeyboardEvent): void => {
      if (e.code !== 'Backquote') return
      e.preventDefault()
      endTalk()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [beginTalk, endTalk])

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      {session ? (
        <button
          // Press-and-hold with the mouse also works, as an alternative to ~.
          onPointerDown={() => beginTalk()}
          onPointerUp={() => endTalk()}
          onPointerLeave={() => endTalk()}
          disabled={!ready}
          className={`rounded-lg border px-4 py-2 text-sm font-medium backdrop-blur-sm transition-colors ${
            recording
              ? 'animate-pulse border-danger/50 bg-danger/15 text-danger'
              : 'border-accent/40 bg-accent/10 text-accent hover:bg-accent/20 disabled:opacity-40'
          }`}
        >
          {recording ? '● Listening — release to send' : 'Hold ` (or this button) to talk'}
        </button>
      ) : (
        <div className="rounded-md border border-white/10 bg-transparent px-3 py-2 text-xs text-white/50">
          Start a session in Settings to begin.
        </div>
      )}

      <div className="min-h-0 flex-1">
        <SuggestionHUD />
      </div>

      {status && <div className="text-xs text-white/40">{status}</div>}
    </div>
  )
}
