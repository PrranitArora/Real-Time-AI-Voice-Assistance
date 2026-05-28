import { create } from 'zustand'
import type {
  AppSettings,
  AssistFormat,
  ContextProfile,
  KeyStatus,
  Session,
  TranscriptLine
} from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'

export interface LiveSuggestion {
  requestId: string
  questionText: string
  format: AssistFormat
  content: string
  streaming: boolean
  error?: string
}

interface AppState {
  settings: AppSettings
  keyStatus: KeyStatus
  profiles: ContextProfile[]
  session: Session | null
  transcript: TranscriptLine[]
  suggestions: LiveSuggestion[]
  captureApplied: boolean
  captureRequested: boolean

  init: () => Promise<void>
  patchSettings: (patch: Partial<AppSettings>) => Promise<void>
  refreshKeyStatus: () => Promise<void>
  refreshProfiles: () => Promise<void>
  setSession: (s: Session | null) => void
  addTranscript: (l: TranscriptLine) => void
  upsertSuggestion: (s: LiveSuggestion) => void
  setCapture: (applied: boolean, requested: boolean) => void
}

export const useStore = create<AppState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  keyStatus: 'missing',
  profiles: [],
  session: null,
  transcript: [],
  suggestions: [],
  captureApplied: false,
  captureRequested: false,

  init: async () => {
    const [settings, keyStatus, profiles, capture] = await Promise.all([
      window.api.getSettings(),
      window.api.getKeyStatus(),
      window.api.listProfiles(),
      window.api.getCaptureStatus()
    ])
    set({
      settings,
      keyStatus,
      profiles,
      captureApplied: capture.applied,
      captureRequested: capture.requested
    })
  },

  patchSettings: async (patch) => {
    const settings = await window.api.updateSettings(patch)
    set({ settings })
  },

  refreshKeyStatus: async () => set({ keyStatus: await window.api.getKeyStatus() }),
  refreshProfiles: async () => set({ profiles: await window.api.listProfiles() }),

  setSession: (session) => set({ session, transcript: [], suggestions: [] }),
  addTranscript: (l) => set({ transcript: [...get().transcript, l] }),

  upsertSuggestion: (s) => {
    const list = get().suggestions
    const idx = list.findIndex((x) => x.requestId === s.requestId)
    if (idx === -1) set({ suggestions: [s, ...list].slice(0, 30) })
    else {
      const next = [...list]
      next[idx] = s
      set({ suggestions: next })
    }
  },

  setCapture: (applied, requested) =>
    set({ captureApplied: applied, captureRequested: requested })
}))
