import { pbkdf2Async } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes, randomBytes } from '@noble/hashes/utils.js'
import { newId, nowIso } from '@/core/data'
import { AuthError, type AuthEvent, type AuthService, type AuthUser, type SignUpProfileInput } from '../types'

/**
 * 로컬 모드용 간단한 계정 (개발·체험용).
 * 계정과 세션을 브라우저 저장소에만 둔다. 비밀번호는 PBKDF2-SHA256 해시로만 저장한다.
 * 서버가 없으므로 이메일 발송(비밀번호 재설정)은 지원하지 않는다.
 */

/** localStorage 와 같은 모양 (테스트에서 메모리 저장소로 바꿔 끼운다) */
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

interface LocalAccount {
  user_id: string
  email: string
  password_hash: string
  salt: string
  iterations: number
  profile: SignUpProfileInput | null
  created_at: string
}

const ACCOUNTS_KEY = 'fortraveler.local_accounts'
const SESSION_KEY = 'fortraveler.local_session'
const DEFAULT_ITERATIONS = 60_000

export function memoryStore(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}

const normalizeEmail = (email: string) => email.trim().toLowerCase()

async function hashPassword(password: string, saltHex: string, iterations: number): Promise<string> {
  const key = await pbkdf2Async(sha256, password, hexToBytes(saltHex), { c: iterations, dkLen: 32 })
  return bytesToHex(key)
}

export class LocalAuth implements AuthService {
  readonly mode = 'local' as const
  private readonly store: KeyValueStore
  private readonly iterations: number
  private readonly listeners = new Set<(user: AuthUser | null, event: AuthEvent) => void>()

  constructor(options: { store?: KeyValueStore; iterations?: number } = {}) {
    this.store = options.store ?? localStorage
    this.iterations = options.iterations ?? DEFAULT_ITERATIONS
  }

  private readAccounts(): LocalAccount[] {
    try {
      const parsed: unknown = JSON.parse(this.store.getItem(ACCOUNTS_KEY) ?? '[]')
      return Array.isArray(parsed) ? (parsed as LocalAccount[]) : []
    } catch {
      return []
    }
  }

  private writeAccounts(accounts: LocalAccount[]) {
    this.store.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  }

  private setSession(user: AuthUser | null, event: AuthEvent) {
    if (user) this.store.setItem(SESSION_KEY, JSON.stringify(user))
    else this.store.removeItem(SESSION_KEY)
    for (const listener of this.listeners) listener(user, event)
  }

  private currentAccount(): LocalAccount | undefined {
    const user = this.readSession()
    return user ? this.readAccounts().find((a) => a.user_id === user.user_id) : undefined
  }

  private readSession(): AuthUser | null {
    try {
      const parsed = JSON.parse(this.store.getItem(SESSION_KEY) ?? 'null') as AuthUser | null
      return parsed && typeof parsed.user_id === 'string' && typeof parsed.email === 'string' ? parsed : null
    } catch {
      return null
    }
  }

  async getUser(): Promise<AuthUser | null> {
    const session = this.readSession()
    // 계정이 지워졌으면 세션도 무효
    if (session && !this.readAccounts().some((a) => a.user_id === session.user_id)) return null
    return session
  }

  onChange(listener: (user: AuthUser | null, event: AuthEvent) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  async signUp(input: { email: string; password: string; profile: SignUpProfileInput }): Promise<AuthUser> {
    const email = normalizeEmail(input.email)
    if (input.password.length < 8) throw new AuthError('weak_password')
    const accounts = this.readAccounts()
    if (accounts.some((a) => a.email === email)) throw new AuthError('email_taken')
    const salt = bytesToHex(randomBytes(16))
    const account: LocalAccount = {
      user_id: newId(),
      email,
      salt,
      iterations: this.iterations,
      password_hash: await hashPassword(input.password, salt, this.iterations),
      profile: input.profile,
      created_at: nowIso(),
    }
    this.writeAccounts([...accounts, account])
    const user = { user_id: account.user_id, email }
    this.setSession(user, 'signed_in')
    return user
  }

  async signIn(input: { email: string; password: string }): Promise<AuthUser> {
    const email = normalizeEmail(input.email)
    const account = this.readAccounts().find((a) => a.email === email)
    if (!account) throw new AuthError('invalid_credentials')
    const hash = await hashPassword(input.password, account.salt, account.iterations)
    if (hash !== account.password_hash) throw new AuthError('invalid_credentials')
    const user = { user_id: account.user_id, email }
    this.setSession(user, 'signed_in')
    return user
  }

  async signOut(): Promise<void> {
    this.setSession(null, 'signed_out')
  }

  async requestPasswordReset(_email: string): Promise<void> {
    throw new AuthError(
      'not_supported',
      '로컬 모드에서는 재설정 메일을 보낼 수 없어요. 이 브라우저에서 새 계정으로 가입해 주세요.',
    )
  }

  async updatePassword(newPassword: string): Promise<void> {
    const account = this.currentAccount()
    if (!account) throw new AuthError('not_signed_in')
    if (newPassword.length < 8) throw new AuthError('weak_password')
    const salt = bytesToHex(randomBytes(16))
    const updated: LocalAccount = {
      ...account,
      salt,
      iterations: this.iterations,
      password_hash: await hashPassword(newPassword, salt, this.iterations),
    }
    this.writeAccounts(this.readAccounts().map((a) => (a.user_id === account.user_id ? updated : a)))
    this.setSession({ user_id: account.user_id, email: account.email }, 'user_updated')
  }

  async signUpMetadata(): Promise<SignUpProfileInput | null> {
    return this.currentAccount()?.profile ?? null
  }
}
