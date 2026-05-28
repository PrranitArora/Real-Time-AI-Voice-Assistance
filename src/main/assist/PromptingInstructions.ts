// PromptingInstructions
// -----------------------------------------------------------------------------
// Single source of truth for everything we say to the language model: the
// coaching persona, the per-format output instructions, and how the user's
// context profile + live transcript are assembled into the request. Keep ALL
// prompt wording here so it can be tuned in one place.

import type { AssistFormat, ContextProfile, TranscriptLine } from '@shared/types'
import type { ChatMessage } from '../llm/provider'

// The core persona / guardrails sent on every request.
const PERSONA = [
  'You are a real-time conversation COACHING aid. You help the user organize their own thoughts.',
  "You are NOT a replacement for the user's voice: never write a verbatim script to read aloud.",
  'Give scaffolding the user rephrases in their own words. Be fast, concise, and directly relevant.',
  'Ground every suggestion in the user context provided below. Never invent facts about the user.'
].join('\n')

// Output shape instructions, keyed by the format the user picked in Settings.
const FORMAT_INSTRUCTIONS: Record<AssistFormat, string> = {
  talking_points:
    'Respond with 3-5 concise bullet talking points. Each bullet is a short phrase, not a full sentence. Do NOT write a script to read aloud.',
  structured:
    'Respond with a brief structured outline the user can speak from (e.g. Situation / Task / Action / Result for behavioral questions, or a labeled outline otherwise). Keep each part to one short line.',
  clarifying:
    'First state in one line what the question is really asking. Then give 2-3 clarifying angles or follow-up questions the user could ask, plus the single key point to cover.'
}

function clip(label: string, value: string, max = 1500): string {
  const v = (value || '').trim()
  if (!v) return ''
  return `${label}:\n${v.length > max ? v.slice(0, max) + '…' : v}\n`
}

// Assembles the user's saved context profile into a single context block.
function renderContext(profile: ContextProfile | null): string {
  if (!profile) return '(No context profile loaded.)'
  return [
    clip('Resume', profile.resume),
    clip('Job description', profile.jobDescription),
    clip('Goals for this session', profile.goals),
    clip('Domain glossary', profile.glossary, 600),
    clip('Points to emphasize', profile.doSay, 400),
    clip('Things to avoid saying', profile.dontSay, 400)
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildSystemPrompt(
  profile: ContextProfile | null,
  format: AssistFormat
): string {
  return [
    PERSONA,
    '',
    FORMAT_INSTRUCTIONS[format],
    '',
    '--- USER CONTEXT ---',
    renderContext(profile)
  ].join('\n')
}

export function buildUserPrompt(question: string, recent: TranscriptLine[]): string {
  const transcript = recent
    .map((l) => `${l.speaker === 'self' ? 'Me' : 'Them'}: ${l.text}`)
    .join('\n')
  return [
    transcript ? `Recent conversation:\n${transcript}\n` : '',
    `The current question / prompt to help me answer:\n"${question}"`
  ]
    .filter(Boolean)
    .join('\n')
}

// The single entry point the assist engine calls to turn a detected question +
// context into the chat messages sent to the model.
export function buildMessages(
  question: string,
  profile: ContextProfile | null,
  recent: TranscriptLine[],
  format: AssistFormat
): ChatMessage[] {
  return [
    { role: 'system', content: buildSystemPrompt(profile, format) },
    { role: 'user', content: buildUserPrompt(question, recent) }
  ]
}
