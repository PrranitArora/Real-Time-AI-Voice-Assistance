import { app, BrowserWindow, globalShortcut, Menu, session } from 'electron'
import { initDb, getSettings } from './storage/db'
import { registerIpc } from './ipc/handlers'
import {
  createMainWindow,
  getMainWindow,
  setMarkerVisible
} from './windows/manager'
import { IPC } from '@shared/ipc'

function registerMarkerHotkey(): void {
  // Ctrl/Cmd+Shift+H shows the visible "[Hidden Text]" marker. (The app window
  // itself is always excluded from capture, so there is nothing to "panic-hide".)
  const accelerator = 'CommandOrControl+Shift+H'
  globalShortcut.register(accelerator, () => {
    setMarkerVisible(true)
    getMainWindow()?.webContents.send(IPC.hiddenModeChanged, true)
  })
}

function grantMediaPermissions(): void {
  // Allow microphone capture (getUserMedia) for our own renderer.
  const audioPermissions = new Set(['media', 'audioCapture', 'mediaKeySystem'])
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(audioPermissions.has(permission))
  })
  session.defaultSession.setPermissionCheckHandler((_wc, permission) =>
    audioPermissions.has(permission)
  )
}

app.whenReady().then(() => {
  // Remove the application menu entirely (no File/Edit/View/Window/Help).
  Menu.setApplicationMenu(null)

  initDb()
  registerIpc()
  grantMediaPermissions()
  createMainWindow() // window is excluded from capture on creation (always)
  registerMarkerHotkey()

  // Re-apply the persisted marker preference on launch.
  const settings = getSettings()
  if (settings.hiddenMode) setMarkerVisible(true)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})
