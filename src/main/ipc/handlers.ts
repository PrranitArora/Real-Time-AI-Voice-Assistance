import { ipcMain } from 'electron'
import type { AppSettings, ContextProfile, TranscriptLine } from '@shared/types'
import { IPC, type AssistRequest } from '@shared/ipc'
import {
  appendTranscript,
  deleteProfile,
  endSession,
  getSettings,
  listProfiles,
  saveProfile,
  saveSettings,
  startSession
} from '../storage/db'
import { clearSecret, hasSecret, setSecret } from '../storage/secrets'
import { googleProvider } from '../llm/google'
import { cancelAllAssist, runAssist } from '../assist/orchestrator'
import {
  getCaptureStatus,
  getMainWindow,
  setMarkerVisible
} from '../windows/manager'

export function registerIpc(): void {
  // settings
  ipcMain.handle(IPC.settingsGet, () => getSettings())
  ipcMain.handle(IPC.settingsUpdate, (_e, patch: Partial<AppSettings>) => {
    const next = { ...getSettings(), ...patch }
    saveSettings(next)
    return next
  })

  // api key
  ipcMain.handle(IPC.keyGetStatus, () => (hasSecret('google') ? 'present' : 'missing'))
  ipcMain.handle(IPC.keySet, (_e, key: string) => setSecret('google', key.trim()))
  ipcMain.handle(IPC.keyValidate, (_e, model: string) => googleProvider.validate(model))
  ipcMain.handle(IPC.keyClear, () => clearSecret('google'))

  // profiles
  ipcMain.handle(IPC.profilesList, () => listProfiles())
  ipcMain.handle(IPC.profilesSave, (_e, p: ContextProfile) => saveProfile(p))
  ipcMain.handle(IPC.profilesDelete, (_e, id: string) => deleteProfile(id))

  // sessions
  ipcMain.handle(IPC.sessionStart, (_e, profileId: string | null) =>
    startSession(profileId)
  )
  ipcMain.handle(IPC.sessionEnd, (_e, sessionId: string) => {
    cancelAllAssist()
    endSession(sessionId)
  })

  // transcript
  ipcMain.handle(IPC.transcriptAppend, (_e, line: TranscriptLine) =>
    appendTranscript(line)
  )

  // assist
  ipcMain.handle(IPC.assistRequest, async (e, req: AssistRequest) => {
    const requestId = await runAssist(e.sender, req.sessionId, req.questionText)
    return { requestId }
  })

  // The app window is always excluded from capture; this only toggles the
  // visible "[Hidden Text]" marker shown to other participants.
  ipcMain.handle(IPC.captureSetProtection, (_e, enabled: boolean) => {
    const status = setMarkerVisible(enabled)
    const next = { ...getSettings(), hiddenMode: enabled }
    saveSettings(next)
    getMainWindow()?.webContents.send(IPC.hiddenModeChanged, enabled)
    return status
  })
  ipcMain.handle(IPC.captureGetStatus, () => getCaptureStatus())
  ipcMain.handle(IPC.capturePanicHide, () => {
    setMarkerVisible(true)
    const next = { ...getSettings(), hiddenMode: true }
    saveSettings(next)
    getMainWindow()?.webContents.send(IPC.hiddenModeChanged, true)
  })
}
