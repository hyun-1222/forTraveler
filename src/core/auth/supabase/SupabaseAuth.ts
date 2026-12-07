import type { AuthChangeEvent, Session, SupabaseClient } from '@supabase/supabase-js'
import { AuthError, type AuthErrorCode, type AuthEvent, type AuthService, type AuthUser, type SignUpProfileInput } from '../types'

/** Supabase Auth(이메일+비밀번호) 구현. 세션은 supabase-js 가 브라우저에 유지한다. */
export class SupabaseAuth implements AuthService {
  readonly mode = 'server' as const

  constructor(private readonly client: SupabaseClient) {}

  async getUser(): Promise<AuthUser | null> {
    const { data } = await this.client.auth.getSession()
    return toUser(data.session)
  }

  onChange(listener: (user: AuthUser | null, event: AuthEvent) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((event, session) => {
      const mapped = mapEvent(event)
      // 주의: 이 콜백 안에서 supabase 호출을 기다리면 교착될 수 있어 바로 넘기기만 한다
      if (mapped) listener(toUser(session), mapped)
    })
    return () => data.subscription.unsubscribe()
  }

  async signUp(input: { email: string; password: string; profile: SignUpProfileInput }): Promise<AuthUser> {
    const { data, error } = await this.client.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      // 프로필 저장이 실패해도 다음 로그인 때 다시 만들 수 있게 가입 정보에 함께 둔다
      options: { data: { ...input.profile } },
    })
    if (error) throw toAuthError(error)
    if (!data.session) throw new AuthError('email_confirmation_required')
    return toUser(data.session)!
  }

  async signIn(input: { email: string; password: string }): Promise<AuthUser> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: input.email.trim(),
      password: input.password,
    })
    if (error) throw toAuthError(error)
    return toUser(data.session)!
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut()
    if (error) throw toAuthError(error)
  }

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw toAuthError(error)
  }

  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await this.client.auth.updateUser({ password: newPassword })
    if (error) throw toAuthError(error)
  }

  async signUpMetadata(): Promise<SignUpProfileInput | null> {
    const { data } = await this.client.auth.getSession()
    const meta = data.session?.user.user_metadata as Record<string, unknown> | undefined
    if (!meta) return null
    const { nickname, country_code, base_currency } = meta
    if (typeof nickname !== 'string' || typeof country_code !== 'string' || typeof base_currency !== 'string') return null
    return { nickname, country_code, base_currency }
  }
}

function toUser(session: Session | null): AuthUser | null {
  if (!session) return null
  return { user_id: session.user.id, email: session.user.email ?? '' }
}

function mapEvent(event: AuthChangeEvent): AuthEvent | null {
  switch (event) {
    case 'SIGNED_IN':
      return 'signed_in'
    case 'SIGNED_OUT':
      return 'signed_out'
    case 'PASSWORD_RECOVERY':
      return 'password_recovery'
    case 'USER_UPDATED':
      return 'user_updated'
    default:
      return null
  }
}

const CODE_MAP: Record<string, AuthErrorCode> = {
  user_already_exists: 'email_taken',
  email_exists: 'email_taken',
  invalid_credentials: 'invalid_credentials',
  weak_password: 'weak_password',
  email_address_invalid: 'invalid_email',
  over_email_send_rate_limit: 'rate_limited',
  over_request_rate_limit: 'rate_limited',
  email_not_confirmed: 'email_confirmation_required',
  same_password: 'same_password',
}

function toAuthError(error: { code?: string; name?: string; status?: number }): AuthError {
  if (error.code && CODE_MAP[error.code]) return new AuthError(CODE_MAP[error.code]!)
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return new AuthError('network')
  return new AuthError('unknown')
}
