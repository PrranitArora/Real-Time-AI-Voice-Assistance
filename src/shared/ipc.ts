// Canonical IPC channel names + the typed surface exposed on window.api.
// Both preload and renderer import from here so the contract stays in sync.

import type {
  AppSettings,
  AssistSuggestion,
  CaptureProtectionStatus,
  ContextProfile,
  KeyStatus,
  KeyValidationResult,
  Session,
  TranscriptLine
} from './types'

export const IPC = {
  // settings
  settingsGet: 'settings:get',
  settingsUpdate: 'settings:update',
  // api key
  keyGetStatus: 'key:getStatus',
  keySet: 'key:set',
  keyValidate: 'key:validate',
  keyClear: 'key:clear',
  // profiles
  profilesList: 'profiles:list',
  profilesSave: 'profiles:save',
  profilesDelete: 'profiles:delete',
  // session
  sessionStart: 'session:start',
  sessionEnd: 'session:end',
  // transcript (renderer -> main): a finalized utterance from STT
  transcriptAppend: 'transcript:append',
  // assist
  assistRequest: 'assist:request',
  // assist streaming (main -> renderer) events
  assistDelta: 'assist:delta',
  assistDone: 'assist:done',
  assistError: 'assist:error',
  // capture protection / hidden mode
  captureSetProtection: 'capture:setProtection',
  captureGetStatus: 'capture:getStatus',
  capturePanicHide: 'capture:panicHide',
  // main -> renderer broadcast when hidden mode toggles (e.g. via hotkey)
  hiddenModeChanged: 'hidden:changed'
} as const

export interface AssistRequest {
  sessionId: string
  questionText: string
}

// The shape exposed via contextBridge as window.api
export interface RendererApi {
  getSettings(): Promise<AppSettings>
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>

  getKeyStatus(): Promise<KeyStatus>
  setKey(key: string): Promise<void>
  validateKey(model: string): Promise<KeyValidationResult>
  clearKey(): Promise<void>

  listProfiles(): Promise<ContextProfile[]>
  saveProfile(profile: ContextProfile): Promise<ContextProfile>
  deleteProfile(id: string): Promise<void>

  startSession(profileId: string | null): Promise<Session>
  endSession(sessionId: string): Promise<void>

  appendTranscript(line: TranscriptLine): Promise<void>
  requestAssist(req: AssistRequest): Promise<{ requestId: string }>

  setCaptureProtection(enabled: boolean): Promise<CaptureProtectionStatus>
  getCaptureStatus(): Promise<CaptureProtectionStatus>
  panicHide(): Promise<void>

  onAssistDelta(cb: (p: { requestId: string; delta: string }) => void): () => void
  onAssistDone(cb: (p: { requestId: string; suggestion: AssistSuggestion }) => void): () => void
  onAssistError(cb: (p: { requestId: string; message: string }) => void): () => void
  onHiddenModeChanged(cb: (enabled: boolean) => void): () => void
}

declare global {
  interface Window {
    api: RendererApi
  }
}
