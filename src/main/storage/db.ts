import Database from 'better-sqlite3-multiple-ciphers'
import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import type {
  AppSettings,
  AssistSuggestion,
  ContextProfile,
  Session,
  TranscriptLine
} from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'
import { getOrCreateDbKey } from './secrets'

let db: Database.Database

export function initDb(): void {
  const path = join(app.getPath('userData'), 'lat.db')
  db = new Database(path)
  // Encrypt the database at rest with SQLCipher-compatible cipher.
  db.pragma(`key = '${getOrCreateDbKey()}'`)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      resume TEXT NOT NULL DEFAULT '',
      jobDescription TEXT NOT NULL DEFAULT '',
      goals TEXT NOT NULL DEFAULT '',
      glossary TEXT NOT NULL DEFAULT '',
      doSay TEXT NOT NULL DEFAULT '',
      dontSay TEXT NOT NULL DEFAULT '',
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      startedAt INTEGER NOT NULL,
      endedAt INTEGER,
      profileId TEXT,
      title TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS transcript (
      id TEXT PRIMARY KEY,
      sessionId TEXT NOT NULL,
      ts INTEGER NOT NULL,
      speaker TEXT NOT NULL,
      text TEXT NOT NULL,
      isQuestion INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (sessionId) REFERENCES sessions(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS suggestions (
      id TEXT PRIMARY KEY,
      sessionId TEXT NOT NULL,
      ts INTEGER NOT NULL,
      questionText TEXT NOT NULL,
      format TEXT NOT NULL,
      content TEXT NOT NULL,
      FOREIGN KEY (sessionId) REFERENCES sessions(id) ON DELETE CASCADE
    );
  `)
}

// ---- settings ----
export function getSettings(): AppSettings {
  const row = db.prepare('SELECT json FROM settings WHERE id = 1').get() as
    | { json: string }
    | undefined
  if (!row) return { ...DEFAULT_SETTINGS }
  return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.json) as Partial<AppSettings>) }
}

export function saveSettings(s: AppSettings): void {
  db.prepare(
    `INSERT INTO settings (id, json) VALUES (1, @json)
     ON CONFLICT(id) DO UPDATE SET json = @json`
  ).run({ json: JSON.stringify(s) })
}

// ---- profiles ----
export function listProfiles(): ContextProfile[] {
  return db
    .prepare('SELECT * FROM profiles ORDER BY updatedAt DESC')
    .all() as ContextProfile[]
}

export function saveProfile(p: ContextProfile): ContextProfile {
  const now = Date.now()
  const profile: ContextProfile = {
    ...p,
    id: p.id || randomUUID(),
    createdAt: p.createdAt || now,
    updatedAt: now
  }
  db.prepare(
    `INSERT INTO profiles
       (id, name, resume, jobDescription, goals, glossary, doSay, dontSay, createdAt, updatedAt)
     VALUES
       (@id, @name, @resume, @jobDescription, @goals, @glossary, @doSay, @dontSay, @createdAt, @updatedAt)
     ON CONFLICT(id) DO UPDATE SET
       name=@name, resume=@resume, jobDescription=@jobDescription, goals=@goals,
       glossary=@glossary, doSay=@doSay, dontSay=@dontSay, updatedAt=@updatedAt`
  ).run(profile)
  return profile
}

export function deleteProfile(id: string): void {
  db.prepare('DELETE FROM profiles WHERE id = ?').run(id)
}

export function getProfile(id: string): ContextProfile | null {
  return (
    (db.prepare('SELECT * FROM profiles WHERE id = ?').get(id) as ContextProfile) ?? null
  )
}

// ---- sessions ----
export function startSession(profileId: string | null): Session {
  const session: Session = {
    id: randomUUID(),
    startedAt: Date.now(),
    endedAt: null,
    profileId,
    title: new Date().toLocaleString()
  }
  db.prepare(
    `INSERT INTO sessions (id, startedAt, endedAt, profileId, title)
     VALUES (@id, @startedAt, @endedAt, @profileId, @title)`
  ).run(session)
  return session
}

export function endSession(id: string): void {
  db.prepare('UPDATE sessions SET endedAt = ? WHERE id = ?').run(Date.now(), id)
}

// ---- transcript / suggestions ----
export function appendTranscript(line: TranscriptLine): void {
  db.prepare(
    `INSERT INTO transcript (id, sessionId, ts, speaker, text, isQuestion)
     VALUES (@id, @sessionId, @ts, @speaker, @text, @isQuestion)`
  ).run({ ...line, isQuestion: line.isQuestion ? 1 : 0 })
}

export function recentTranscript(sessionId: string, limit = 12): TranscriptLine[] {
  const rows = db
    .prepare(
      'SELECT * FROM transcript WHERE sessionId = ? ORDER BY ts DESC LIMIT ?'
    )
    .all(sessionId, limit) as Array<Omit<TranscriptLine, 'isQuestion'> & { isQuestion: number }>
  return rows
    .map((r) => ({ ...r, isQuestion: !!r.isQuestion }))
    .reverse()
}

export function saveSuggestion(s: AssistSuggestion): void {
  db.prepare(
    `INSERT INTO suggestions (id, sessionId, ts, questionText, format, content)
     VALUES (@id, @sessionId, @ts, @questionText, @format, @content)`
  ).run(s)
}
