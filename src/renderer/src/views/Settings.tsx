import { useState } from 'react'
import type { AssistFormat } from '@shared/types'
import { useStore } from '../store/useStore'
import ContextProfileEditor from '../components/ContextProfileEditor'
import ModeToggle from '../components/ModeToggle'

const MODELS = [
  'gemini-3.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-pro',
  'gemini-1.5-flash'
]
const FORMATS: { id: AssistFormat; label: string }[] = [
  { id: 'talking_points', label: 'Talking points' },
  { id: 'structured', label: 'Structured answer' },
  { id: 'clarifying', label: 'Clarifying insight' }
]

export default function Settings(): JSX.Element {
  const settings = useStore((s) => s.settings)
  const patchSettings = useStore((s) => s.patchSettings)
  const keyStatus = useStore((s) => s.keyStatus)
  const refreshKeyStatus = useStore((s) => s.refreshKeyStatus)
  const session = useStore((s) => s.session)
  const setSession = useStore((s) => s.setSession)

  const [keyInput, setKeyInput] = useState('')
  const [validating, setValidating] = useState(false)
  const [validateMsg, setValidateMsg] = useState('')

  const startSession = async (): Promise<void> => {
    const s = await window.api.startSession(settings.activeProfileId)
    setSession(s)
  }

  const endSession = async (): Promise<void> => {
    if (!session) return
    await window.api.endSession(session.id)
    setSession(null)
  }

  const saveKey = async (): Promise<void> => {
    if (!keyInput.trim()) return
    await window.api.setKey(keyInput.trim())
    setKeyInput('')
    await refreshKeyStatus()
    setValidateMsg('Key stored securely (OS keychain).')
  }

  const validate = async (): Promise<void> => {
    setValidating(true)
    setValidateMsg('Validating…')
    const res = await window.api.validateKey(settings.model)
    setValidateMsg(res.message)
    setValidating(false)
  }

  const clearKey = async (): Promise<void> => {
    await window.api.clearKey()
    await refreshKeyStatus()
    setValidateMsg('Key cleared.')
  }

  return (
    <div className="h-full space-y-6 overflow-y-auto p-5">
      <div className="flex items-baseline justify-between">
        <h1 className="text-base font-semibold text-accent">Live Assistance Tool</h1>
        <span className="text-xs text-white/40">Press ~ to switch pages</span>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">
          Session
        </h2>
        <div className="flex items-center gap-3">
          {session ? (
            <button
              onClick={() => void endSession()}
              className="rounded-md border border-white/10 bg-transparent px-4 py-1.5 text-sm text-white/80 backdrop-blur-sm hover:bg-white/5"
            >
              End session
            </button>
          ) : (
            <button
              onClick={() => void startSession()}
              className="rounded-md border border-accent/40 bg-accent/10 px-4 py-1.5 text-sm font-medium text-accent backdrop-blur-sm hover:bg-accent/20"
            >
              Start session
            </button>
          )}
          <span className="text-xs text-white/40">
            {session
              ? 'Active — switch to Live Assist (press ~) and hold ` to talk.'
              : 'No active session.'}
          </span>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">
          Screen-share marker
        </h2>
        <ModeToggle />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">
          Google Gemini API key
        </h2>
        <p className="text-xs text-white/40">
          Stored encrypted via your OS keychain (safeStorage). Never written in
          plaintext, never sent anywhere except Google. Get a key from Google AI
          Studio.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder={keyStatus === 'present' ? '•••• key stored ••••' : 'AIza…'}
            className="flex-1 rounded-md border border-white/10 bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            onClick={() => void saveKey()}
            className="rounded-md border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-medium text-accent backdrop-blur-sm hover:bg-accent/20"
          >
            Save
          </button>
          <button
            onClick={() => void validate()}
            disabled={validating || keyStatus !== 'present'}
            className="rounded-md border border-white/10 bg-transparent px-4 py-2 text-sm backdrop-blur-sm hover:bg-white/5 disabled:opacity-40"
          >
            Validate
          </button>
          {keyStatus === 'present' && (
            <button
              onClick={() => void clearKey()}
              className="rounded-md border border-danger/30 bg-transparent px-3 py-2 text-sm text-danger backdrop-blur-sm hover:bg-danger/10"
            >
              Clear
            </button>
          )}
        </div>
        {validateMsg && <div className="text-xs text-white/60">{validateMsg}</div>}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">
          Model & output
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            Model
            <select
              value={settings.model}
              onChange={(e) => void patchSettings({ model: e.target.value })}
              className="rounded-md border border-white/10 bg-bg px-2 py-1.5 text-sm"
            >
              {MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            Format
            <select
              value={settings.assistFormat}
              onChange={(e) =>
                void patchSettings({ assistFormat: e.target.value as AssistFormat })
              }
              className="rounded-md border border-white/10 bg-bg px-2 py-1.5 text-sm"
            >
              {FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            Max answer tokens
            <input
              type="number"
              min={80}
              max={1000}
              value={settings.maxAnswerTokens}
              onChange={(e) =>
                void patchSettings({ maxAnswerTokens: Number(e.target.value) })
              }
              className="w-24 rounded-md border border-white/10 bg-bg px-2 py-1.5 text-sm"
            />
          </label>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">
          Appearance
        </h2>
        <label className="block max-w-md">
          <div className="mb-1 flex items-center justify-between text-sm">
            <span>Window opacity</span>
            <span className="text-white/50">
              {Math.round(settings.surfaceOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.95}
            step={0.05}
            value={settings.surfaceOpacity}
            onChange={(e) =>
              void patchSettings({ surfaceOpacity: Number(e.target.value) })
            }
            className="w-full accent-accent"
          />
          <p className="mt-1 text-xs text-white/40">
            Lower values make the glass surfaces more see-through. Text stays crisp.
          </p>
        </label>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">
          Context profiles
        </h2>
        <ContextProfileEditor />
      </section>
    </div>
  )
}
