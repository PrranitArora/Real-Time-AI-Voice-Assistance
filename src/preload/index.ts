import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AssistRequest, type RendererApi } from '@shared/ipc'
import type {
  AppSettings,
  AssistSuggestion,
  ContextProfile,
  TranscriptLine
} from '@shared/types'

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_e: unknown, payload: T): void => cb(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: RendererApi = {
  getSettings: () => ipcRenderer.invoke(IPC.settingsGet),
  updateSettings: (patch: Partial<AppSettings>) =>
    ipcRenderer.invoke(IPC.settingsUpdate, patch),

  getKeyStatus: () => ipcRenderer.invoke(IPC.keyGetStatus),
  setKey: (key: string) => ipcRenderer.invoke(IPC.keySet, key),
  validateKey: (model: string) => ipcRenderer.invoke(IPC.keyValidate, model),
  clearKey: () => ipcRenderer.invoke(IPC.keyClear),

  listProfiles: () => ipcRenderer.invoke(IPC.profilesList),
  saveProfile: (p: ContextProfile) => ipcRenderer.invoke(IPC.profilesSave, p),
  deleteProfile: (id: string) => ipcRenderer.invoke(IPC.profilesDelete, id),

  startSession: (profileId: string | null) =>
    ipcRenderer.invoke(IPC.sessionStart, profileId),
  endSession: (sessionId: string) => ipcRenderer.invoke(IPC.sessionEnd, sessionId),

  appendTranscript: (line: TranscriptLine) =>
    ipcRenderer.invoke(IPC.transcriptAppend, line),
  requestAssist: (req: AssistRequest) => ipcRenderer.invoke(IPC.assistRequest, req),

  setCaptureProtection: (enabled: boolean) =>
    ipcRenderer.invoke(IPC.captureSetProtection, enabled),
  getCaptureStatus: () => ipcRenderer.invoke(IPC.captureGetStatus),
  panicHide: () => ipcRenderer.invoke(IPC.capturePanicHide),

  onAssistDelta: (cb) =>
    subscribe<{ requestId: string; delta: string }>(IPC.assistDelta, cb),
  onAssistDone: (cb) =>
    subscribe<{ requestId: string; suggestion: AssistSuggestion }>(IPC.assistDone, cb),
  onAssistError: (cb) =>
    subscribe<{ requestId: string; message: string }>(IPC.assistError, cb),
  onHiddenModeChanged: (cb) => subscribe<boolean>(IPC.hiddenModeChanged, cb)
}

contextBridge.exposeInMainWorld('api', api)
