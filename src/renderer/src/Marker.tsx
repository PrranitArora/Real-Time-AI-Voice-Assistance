// The marker window. Intentionally NOT capture-protected in the main process,
// so this banner is what other participants see during a screen share.
// This is the ethical transparency signal — never hide its presence.
export default function Marker(): JSX.Element {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-md border border-warn/60 bg-black/70 text-warn"
      style={{ WebkitAppRegion: 'drag' }}
      title="A coaching aid is active. Generated text is hidden from this share."
    >
      <span className="text-sm font-semibold tracking-wide">[Hidden Text]</span>
    </div>
  )
}
