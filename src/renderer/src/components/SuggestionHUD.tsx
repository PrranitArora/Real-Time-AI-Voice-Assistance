import { useStore } from '../store/useStore'

// The assist output surface. Lives in the capture-protected main window, so the
// content is visible locally but excluded from screen shares.
export default function SuggestionHUD(): JSX.Element {
  const suggestions = useStore((s) => s.suggestions)

  return (
    <div className="glass flex h-full flex-col rounded-xl border border-white/10 bg-panel shadow-xl shadow-black/20">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-white/50">
          Suggestions
        </span>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {suggestions.length === 0 && (
          <p className="text-sm text-white/30">
            Detected questions will generate talking points here.
          </p>
        )}
        {suggestions.map((s) => (
          <div
            key={s.requestId}
            className="rounded-md border border-white/10 bg-bg/60 p-3"
          >
            <div className="mb-1 text-xs text-white/40">{s.questionText}</div>
            {s.error ? (
              <div className="text-sm text-danger">Error: {s.error}</div>
            ) : (
              <div className="whitespace-pre-wrap text-sm text-white/90">
                {s.content}
                {s.streaming && <span className="animate-pulse text-accent">▍</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
