import type { DataMode } from '@/core/data'

/** 로그인한 사용자 */
export interface AuthUser {
  user_id: string
  email: string
}

/** 가입할 때 함께 받는 프로필 값 (profiles 테이블 컬럼명 그대로) */
export interface SignUpProfileInput {
  nickname: string
  country_code: string
  base_currency: string
}

export type AuthEvent = 'signed_in' | 'signed_out' | 'password_recovery' | 'user_updated'

/**
 * 인증 인터페이스. 화면은 이것만 쓰고 구현(Supabase Auth / 로컬 계정)은 모른다.
 */
export interface AuthService {
  readonly mode: DataMode
  /** 지금 로그인한 사용자 (브라우저에 유지된 세션). 없으면 null */
  getUser(): Promise<AuthUser | null>
  /** 로그인 상태가 바뀔 때 알림. 반환값을 호출하면 구독 해제 */
  onChange(listener: (user: AuthUser | null, event: AuthEvent) => void): () => void
  /** 가입하고 바로 로그인 상태가 된다 (1차는 이메일 인증 없음) */
  signUp(input: { email: string; password: string; profile: SignUpProfileInput }): Promise<AuthUser>
  signIn(input: { email: string; password: string }): Promise<AuthUser>
  signOut(): Promise<void>
  /** 비밀번호 재설정 메일 요청 (서버 모드만) */
  requestPasswordReset(email: string): Promise<void>
  /** 로그인한 상태(재설정 링크로 들어온 상태 포함)에서 비밀번호 변경 */
  updatePassword(newPassword: string): Promise<void>
  /** 가입 때 넘긴 프로필 값. 프로필 저장이 실패했을 때 다시 만드는 데 쓴다. 없으면 null */
  signUpMetadata(): Promise<SignUpProfileInput | null>
}

export type AuthErrorCode =
  | 'email_taken'
  | 'invalid_credentials'
  | 'weak_password'
  | 'invalid_email'
  | 'rate_limited'
  | 'email_confirmation_required'
  | 'same_password'
  | 'not_supported'
  | 'not_signed_in'
  | 'network'
  | 'unknown'

const MESSAGES: Record<AuthErrorCode, string> = {
  email_taken: '이미 가입된 이메일이에요.',
  invalid_credentials: '이메일 또는 비밀번호가 맞지 않아요.',
  weak_password: '비밀번호가 너무 약해요. 8자 이상으로 정해 주세요.',
  invalid_email: '이메일 형식이 아니에요.',
  rate_limited: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
  email_confirmation_required:
    '서버에서 이메일 인증이 켜져 있어요. Supabase 대시보드에서 Confirm email 을 꺼 주세요.',
  same_password: '지금 비밀번호와 다른 비밀번호를 입력해 주세요.',
  not_supported: '로컬 모드에서는 쓸 수 없는 기능이에요.',
  not_signed_in: '로그인이 필요해요.',
  network: '서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.',
  unknown: '알 수 없는 오류가 났어요. 다시 시도해 주세요.',
}

/** 인증 오류. message 는 화면에 그대로 보여줄 한국어 문장 */
export class AuthError extends Error {
  constructor(
    readonly code: AuthErrorCode,
    message: string = MESSAGES[code],
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

/** 어떤 오류든 화면에 보여줄 한국어 문장으로 */
export function authErrorMessage(error: unknown): string {
  if (error instanceof AuthError) return error.message
  return MESSAGES.unknown
}
