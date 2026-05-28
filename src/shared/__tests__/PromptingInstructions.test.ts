import { describe, expect, it } from 'vitest'
import { buildMessages } from '../../main/assist/PromptingInstructions'
import type { ContextProfile, TranscriptLine } from '../types'

const profile: ContextProfile = {
  id: 'p1',
  name: 'Backend role',
  resume: 'Senior backend engineer, 8 years Go.',
  jobDescription: 'Looking for a distributed systems engineer.',
  goals: 'Show systems depth.',
  glossary: 'LAT = Live Assistance Tool',
  doSay: 'Mention Kafka migration.',
  dontSay: 'Salary expectations.',
  createdAt: 0,
  updatedAt: 0
}

const recent: TranscriptLine[] = [
  {
    id: 't1',
    sessionId: 's1',
    ts: 1,
    speaker: 'other',
    text: 'Thanks for joining.',
    isQuestion: false
  }
]

describe('buildMessages', () => {
  it('produces a system + user message pair', () => {
    const msgs = buildMessages('How do you scale writes?', profile, recent, 'talking_points')
    expect(msgs).toHaveLength(2)
    expect(msgs[0].role).toBe('system')
    expect(msgs[1].role).toBe('user')
  })

  it('embeds profile context in the system prompt', () => {
    const msgs = buildMessages('q', profile, recent, 'structured')
    expect(msgs[0].content).toContain('Senior backend engineer')
    expect(msgs[0].content).toContain('distributed systems engineer')
  })

  it('embeds the question and recent transcript in the user prompt', () => {
    const msgs = buildMessages('How do you scale writes?', profile, recent, 'clarifying')
    expect(msgs[1].content).toContain('How do you scale writes?')
    expect(msgs[1].content).toContain('Thanks for joining.')
  })

  it('works without a profile', () => {
    const msgs = buildMessages('q', null, [], 'talking_points')
    expect(msgs[0].content).toContain('No context profile loaded')
  })
})
