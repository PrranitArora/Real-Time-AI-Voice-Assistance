import { useEffect, useState } from 'react'
import { useStore } from './store/useStore'
import LiveAssist from './views/LiveAssist'
import Settings from './views/Settings'

type Tab = 'live' | 'settings'

export default function App(): JSX.Element {
  const [tab, setTab] = useState<Tab>('live')
  const init = useStore((s) => s.init)
  const upsertSuggestion = useStore((s) => s.upsertSuggestion)
  const setCapture = useStore((s) => s.setCapture)
  const patchSettings = useStore((s) => s.patchSettings)
  const surfaceOpacity = useStore((s) => s.settings.surfaceOpacity)

  useEffect(() => {
    void init()
  }, [init])

  // Drive the glass-surface translucency from the persisted setting.
  useEffect(() => {
    document.documentElement.style.setProperty('--surface-alpha', String(surfaceOpacity))
  }, [surfaceOpacity])

  // ~ (Shift+Backquote) toggles between Live Assist and Settings.
  // Plain ` is reserved for push-to-talk on the Live Assist page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code !== 'Backquote' || !e.shiftKey || e.repeat) return
      const t = e.target as HTMLElement | null
      if (
        t &&
        (t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.tagName === 'SELECT' ||
          t.isContentEditable)
      )
        return
      e.preventDefault()
      setTab((prev) => (prev === 'live' ? 'settings' : 'live'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Wire streaming assist events from the main process into the store.
  useEffect(() => {
    const find = (id: string) =>
      useStore.getState().suggestions.find((x) => x.requestId === id)

    const offDelta = window.api.onAssistDelta(({ requestId, delta }) => {
      const cur = find(requestId)
      if (cur) upsertSuggestion({ ...cur, content: cur.content + delta })
    })
    const offDone = window.api.onAssistDone(({ requestId, suggestion }) => {
      const cur = find(requestId)
      if (cur) upsertSuggestion({ ...cur, content: suggestion.content, streaming: false })
    })
    const offErr = window.api.onAssistError(({ requestId, message }) => {
      const cur = find(requestId)
      if (cur) upsertSuggestion({ ...cur, streaming: false, error: message })
    })
    const offHidden = window.api.onHiddenModeChanged(async (enabled) => {
      const status = await window.api.getCaptureStatus()
      setCapture(status.applied, status.requested)
      void patchSettings({ hiddenMode: enabled })
    })
    return () => {
      offDelta()
      offDone()
      offErr()
      offHidden()
    }
  }, [upsertSuggestion, setCapture, patchSettings])

  return (
    <div className="flex h-full flex-col">
      {/* Thin transparent strip so the frameless window can still be dragged. */}
      <div className="h-6 w-full shrink-0" style={{ WebkitAppRegion: 'drag' }} />
      <main className="min-h-0 flex-1">
        {tab === 'live' ? <LiveAssist /> : <Settings />}
      </main>
    </div>
  )
}
