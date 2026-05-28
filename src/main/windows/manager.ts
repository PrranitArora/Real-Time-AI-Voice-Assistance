import { BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import type { CaptureProtectionStatus } from '@shared/types'

const isDev = !!process.env['ELECTRON_RENDERER_URL']

let mainWindow: BrowserWindow | null = null
let markerWindow: BrowserWindow | null = null
let markerVisible = false

const preload = join(__dirname, '../preload/index.js')

// Capture exclusion is honored by the OS compositor on Windows
// (SetWindowDisplayAffinity + WDA_EXCLUDEFROMCAPTURE) and macOS
// (NSWindow.sharingType = .none). It is a no-op elsewhere.
const captureExclusionSupported =
  process.platform === 'win32' || process.platform === 'darwin'

// Privacy baseline: the app window is ALWAYS excluded from screen capture, from
// the moment it exists. Drawn on the physical monitor, omitted from any data
// handed to screen-capture APIs — so a casual screen share never leaks the
// user's profile, transcript, or suggestions.
function applyMainWindowProtection(): void {
  mainWindow?.setContentProtection(true)
}

function loadRoute(win: BrowserWindow, hash: string): void {
  if (isDev) {
    void win.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#${hash}`)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'), { hash })
  }
}

export function createMainWindow(): BrowserWindow {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 240,
    minHeight: 320,
    show: false,
    autoHideMenuBar: true,
    // No OS title bar / window controls — close via taskbar or Alt+F4.
    frame: false,
    // Stay visible over other windows so the tool remains usable during interviews/calls.
    alwaysOnTop: true,
    // Transparent client area so the OS translucency material shows through.
    backgroundColor: '#00000000',
    // Windows 11 acrylic blur; macOS vibrancy. No-op on other platforms.
    ...(process.platform === 'win32' ? { backgroundMaterial: 'acrylic' as const } : {}),
    ...(process.platform === 'darwin'
      ? { vibrancy: 'under-window' as const, visualEffectState: 'active' as const }
      : {}),
    title: 'Live Assistance Tool',
    webPreferences: {
      preload,
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // Escalate to 'screen-saver' level so it floats above taskbars and fullscreen apps.
  mainWindow.setAlwaysOnTop(true, 'screen-saver')

  // Exclude from capture immediately, and re-assert once the native window is
  // realized (some platforms require the HWND to exist first).
  applyMainWindowProtection()
  mainWindow.on('ready-to-show', () => {
    applyMainWindowProtection()
    mainWindow?.show()
  })
  mainWindow.on('closed', () => {
    mainWindow = null
    destroyMarkerWindow()
  })

  loadRoute(mainWindow, '/')
  return mainWindow
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}

// The marker window is a small always-on-top banner that is intentionally
// NOT capture-protected, so "[Hidden Text]" travels through screen shares.
function ensureMarkerWindow(): void {
  if (markerWindow && !markerWindow.isDestroyed()) return
  const display = screen.getPrimaryDisplay()
  const w = 220
  const h = 44
  markerWindow = new BrowserWindow({
    width: w,
    height: h,
    x: Math.round(display.workArea.x + display.workArea.width - w - 24),
    y: Math.round(display.workArea.y + 24),
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: false,
    webPreferences: { preload, sandbox: false, contextIsolation: true }
  })
  markerWindow.setAlwaysOnTop(true, 'screen-saver')
  // Explicitly DO NOT protect this window — the marker must be visible to viewers.
  markerWindow.setContentProtection(false)
  loadRoute(markerWindow, '/marker')
}

function destroyMarkerWindow(): void {
  if (markerWindow && !markerWindow.isDestroyed()) markerWindow.destroy()
  markerWindow = null
}

// The main window's capture exclusion is permanent and not user-toggleable.
// This function only controls the visible "[Hidden Text]" marker — the honest
// signal shown to other participants when the user is screen-sharing.
export function setMarkerVisible(visible: boolean): CaptureProtectionStatus {
  applyMainWindowProtection() // re-assert the privacy baseline
  markerVisible = visible
  if (visible) {
    ensureMarkerWindow()
  } else {
    destroyMarkerWindow()
  }
  return getCaptureStatus()
}

export function getCaptureStatus(): CaptureProtectionStatus {
  return {
    // `applied` == the app window is excluded from screen capture (always, on
    // supported OSes). If false, the renderer warns the user their screen IS
    // visible.
    applied: captureExclusionSupported,
    // `requested` == whether the visible [Hidden Text] marker is currently shown.
    requested: markerVisible,
    platform: process.platform
  }
}
