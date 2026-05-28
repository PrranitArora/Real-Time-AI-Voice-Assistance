import { describe, expect, it } from 'vitest'
import { isQuestion } from '../questionDetect'

describe('isQuestion', () => {
  it('detects question marks', () => {
    expect(isQuestion('Tell me about a time you led a team.')).toBe(true) // lead phrase
    expect(isQuestion('What is your greatest weakness?')).toBe(true)
  })

  it('detects wh-words at the start', () => {
    expect(isQuestion('How would you design a rate limiter')).toBe(true)
    expect(isQuestion('Why did you leave your last role')).toBe(true)
  })

  it('detects common interview lead phrases', () => {
    expect(isQuestion('Walk me through your resume')).toBe(true)
    expect(isQuestion('Can you describe a hard bug you fixed')).toBe(true)
  })

  it('returns false for statements', () => {
    expect(isQuestion('I worked at a startup for three years.')).toBe(false)
    expect(isQuestion('')).toBe(false)
    expect(isQuestion('The deployment finished successfully.')).toBe(false)
  })
})
