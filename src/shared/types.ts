// Shared domain types used by both the main and renderer processes.

export type AssistFormat = 'talking_points' | 'structured' | 'clarifying'

export interface AppSettings {
  model: string
  assistFormat: AssistFormat
  maxAnswerTokens: number
  // Whether the visible "[Hidden Text]" marker is shown to other participants.
  // (The app window itself is always excluded from screen capture.)
  hiddenMode: boolean
  activeProfileId: string | null
  // Opacity (0..1) of the app's translucent glass surfaces. Lower = more
  // see-through. Drives the --surface-alpha CSS variable.
  surfaceOpacity: number
}

export const DEFAULT_SETTINGS: AppSettings = {
  model: 'gemini-3.5-flash',
  assistFormat: 'talking_points',
  maxAnswerTokens: 350,
  hiddenMode: false,
  activeProfileId: null,
  surfaceOpacity: 0.35
}

export interface ContextProfile {
  id: string
  name: string
  resume: string
  jobDescription: string
  goals: string
  glossary: string
  doSay: string
  dontSay: string
  createdAt: number
  updatedAt: number
}

export type SpeakerRole = 'self' | 'other' | 'unknown'

export interface TranscriptLine {
  id: string
  sessionId: string
  ts: number
  speaker: SpeakerRole
  text: string
  isQuestion: boolean
}

export interface AssistSuggestion {
  id: string
  sessionId: string
  ts: number
  questionText: string
  format: AssistFormat
  content: string
}

export interface Session {
  id: string
  startedAt: number
  endedAt: number | null
  profileId: string | null
  title: string
}

export type KeyStatus = 'missing' | 'present'

export interface KeyValidationResult {
  ok: boolean
  message: string
}

// Whether OS-level screen-capture exclusion was actually applied.
export interface CaptureProtectionStatus {
  requested: boolean
  applied: boolean
  platform: NodeJS.Platform
}
