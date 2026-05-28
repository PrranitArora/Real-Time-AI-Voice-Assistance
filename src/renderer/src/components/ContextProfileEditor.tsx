import { useState } from 'react'
import type { ContextProfile } from '@shared/types'
import { useStore } from '../store/useStore'
import { randomId } from '../lib/id'

function emptyProfile(): ContextProfile {
  const now = Date.now()
  return {
    id: '',
    name: 'New profile',
    resume: '',
    jobDescription: '',
    goals: '',
    glossary: '',
    doSay: '',
    dontSay: '',
    createdAt: now,
    updatedAt: now
  }
}

export default function ContextProfileEditor(): JSX.Element {
  const profiles = useStore((s) => s.profiles)
  const refreshProfiles = useStore((s) => s.refreshProfiles)
  const settings = useStore((s) => s.settings)
  const patchSettings = useStore((s) => s.patchSettings)
  const [draft, setDraft] = useState<ContextProfile>(emptyProfile())

  const edit = (p: ContextProfile): void => setDraft({ ...p })

  const save = async (): Promise<void> => {
    const toSave = draft.id ? draft : { ...draft, id: randomId() }
    const saved = await window.api.saveProfile(toSave)
    await refreshProfiles()
    setDraft(saved)
    if (!settings.activeProfileId) await patchSettings({ activeProfileId: saved.id })
  }

  const remove = async (id: string): Promise<void> => {
    await window.api.deleteProfile(id)
    if (settings.activeProfileId === id) await patchSettings({ activeProfileId: null })
    await refreshProfiles()
    setDraft(emptyProfile())
  }

  const field = (
    label: string,
    key: keyof ContextProfile,
    rows = 3
  ): JSX.Element => (
    <label className="block">
      <span className="mb-1 block text-xs text-white/50">{label}</span>
      <textarea
        rows={rows}
        value={draft[key] as string}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
        className="w-full rounded-md border border-white/10 bg-bg px-2 py-1.5 text-sm outline-none focus:border-accent"
      />
    </label>
  )

  return (
    <div className="grid grid-cols-[220px_1fr] gap-4">
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase text-white/50">Profiles</div>
        {profiles.map((p) => (
          <div
            key={p.id}
            className={`flex items-center justify-between rounded-md border px-2 py-1.5 text-sm ${
              settings.activeProfileId === p.id
                ? 'border-accent/50 bg-accent/10'
                : 'border-white/10'
            }`}
          >
            <button onClick={() => edit(p)} className="truncate text-left">
              {p.name}
            </button>
            <div className="flex items-center gap-1">
              <button
                title="Set active"
                onClick={() => void patchSettings({ activeProfileId: p.id })}
                className="text-xs text-white/40 hover:text-accent"
              >
                ●
              </button>
              <button
                title="Delete"
                onClick={() => void remove(p.id)}
                className="text-xs text-white/40 hover:text-danger"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
        <button
          onClick={() => setDraft(emptyProfile())}
          className="w-full rounded-md border border-dashed border-white/20 py-1.5 text-sm text-white/60 hover:text-white"
        >
          + New profile
        </button>
      </div>

      <div className="space-y-2">
        <label className="block">
          <span className="mb-1 block text-xs text-white/50">Name</span>
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className="w-full rounded-md border border-white/10 bg-bg px-2 py-1.5 text-sm outline-none focus:border-accent"
          />
        </label>
        {field('Resume', 'resume', 5)}
        {field('Job description', 'jobDescription', 5)}
        {field('Goals for this session', 'goals', 2)}
        {field('Domain glossary / jargon', 'glossary', 2)}
        {field('Points to emphasize', 'doSay', 2)}
        {field('Things to avoid saying', 'dontSay', 2)}
        <button
          onClick={() => void save()}
          className="rounded-md border border-accent/40 bg-accent/10 px-4 py-1.5 text-sm font-medium text-accent backdrop-blur-sm hover:bg-accent/20"
        >
          Save profile
        </button>
      </div>
    </div>
  )
}
