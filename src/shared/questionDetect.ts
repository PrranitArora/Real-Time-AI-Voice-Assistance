// Heuristic question detection over a finalized utterance. Cheap and local —
// it gates whether we spend an LLM call. Pure function, unit-tested.

const QUESTION_WORDS = [
  'who',
  'what',
  'when',
  'where',
  'why',
  'how',
  'which',
  'whose',
  'whom'
]

const QUESTION_LEADS = [
  'can you',
  'could you',
  'would you',
  'will you',
  'do you',
  'did you',
  'have you',
  'are you',
  'is there',
  'tell me',
  'walk me through',
  'describe',
  'explain',
  'give me an example',
  'what about',
  'how about'
]

export function isQuestion(textRaw: string): boolean {
  const text = textRaw.trim().toLowerCase()
  if (!text) return false
  if (text.endsWith('?')) return true

  const firstWord = text.split(/\s+/)[0]
  if (QUESTION_WORDS.includes(firstWord)) return true

  for (const lead of QUESTION_LEADS) {
    if (text.startsWith(lead)) return true
  }
  return false
}
