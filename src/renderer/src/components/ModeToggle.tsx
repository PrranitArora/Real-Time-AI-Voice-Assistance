import { useStore } from '../store/useStore'

// The app window is ALWAYS excluded from screen capture (privacy baseline).
// This control only governs the visible "[Hidden Text]" marker — the honest
// signal shown to other participants when the user is screen-sharing. Lives in
// Settings so it doesn't clutter the main window.
export default function ModeToggle(): JSX.Element {
  const captureProtected = useStore((s) => s.captureApplied) // window excluded from capture
  const markerVisible = useStore((s) => s.captureRequested) // [Hidden Text] marker shown
  const setCapture = useStore((s) => s.setCapture)

  const toggleMarker = async (): Promise<void> => {
    const status = await window.api.setCaptureProtection(!markerVisible)
    setCapture(status.applied, status.requested)
  }

  return (
    <div className="max-w-md space-y-2">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-sm">Show “[Hidden Text]” marker</div>
          <div className="text-xs text-white/40">
            Displays a small visible marker to anyone you screen-share with, so the
            aid is never hidden deceptively.
          </div>
        </div>
        <button
          onClick={() => void toggleMarker()}
          className={`shrink-0 rounded-md border px-3 py-1.5 text-sm font-medium backdrop-blur-sm ${
            markerVisible
              ? 'border-accent/40 bg-accent/10 text-accent'
              : 'border-white/10 bg-transparent text-white/70 hover:bg-white/5'
          }`}
        >
          {markerVisible ? 'On' : 'Off'}
        </button>
      </div>
      {!captureProtected && (
        <div className="rounded-md border border-danger/40 bg-transparent px-3 py-1.5 text-xs text-danger">
          ⚠ This OS can’t exclude the window from capture — your screen IS visible.
        </div>
      )}
    </div>
  )
}
