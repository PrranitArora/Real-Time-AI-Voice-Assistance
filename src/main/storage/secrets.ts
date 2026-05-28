import { app, safeStorage } from 'electron'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Secrets are encrypted with the OS-backed safeStorage and written as opaque
// blobs. Plaintext never touches disk. Keys handled here:
//   - "google"  : the user's Google Gemini API key
//   - "dbkey"   : the SQLCipher passphrase (auto-generated once)

function secretsDir(): string {
  const dir = join(app.getPath('userData'), 'secrets')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

function secretPath(name: string): string {
  return join(secretsDir(), `${name}.bin`)
}

function assertEncryptionAvailable(): void {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error(
      'OS secure storage is unavailable. Cannot safely store secrets on this system.'
    )
  }
}

export function setSecret(name: string, value: string): void {
  assertEncryptionAvailable()
  const enc = safeStorage.encryptString(value)
  writeFileSync(secretPath(name), enc)
}

export function getSecret(name: string): string | null {
  const p = secretPath(name)
  if (!existsSync(p)) return null
  assertEncryptionAvailable()
  try {
    return safeStorage.decryptString(readFileSync(p))
  } catch {
    return null
  }
}

export function hasSecret(name: string): boolean {
  return existsSync(secretPath(name))
}

export function clearSecret(name: string): void {
  const p = secretPath(name)
  if (existsSync(p)) writeFileSync(p, Buffer.alloc(0))
}

// Returns the SQLCipher passphrase, generating and persisting one on first run.
export function getOrCreateDbKey(): string {
  const existing = getSecret('dbkey')
  if (existing) return existing
  const key = randomBytes(32).toString('hex')
  setSecret('dbkey', key)
  return key
}
