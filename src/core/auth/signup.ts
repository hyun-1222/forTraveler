import type { Repository } from '@/core/data'
import { createProfile, type Profile } from './profile'
import type { AuthService, AuthUser, SignUpProfileInput } from './types'

/**
 * 가입 직후 각 모듈이 사용자 기본값을 만드는 함수 (예: 가계부의 기본 지갑·카테고리).
 * 모듈이 AppModule.onUserCreated 로 등록하고 shell 이 모아서 넘긴다.
 */
export type UserCreatedHook = (ctx: { repo: Repository; user: AuthUser; profile: Profile }) => Promise<void>

/** 가입 흐름: 계정 만들기 → 프로필 저장 → 모듈별 기본값 만들기 */
export async function signUpWithProfile(params: {
  auth: AuthService
  repo: Repository
  email: string
  password: string
  profile: SignUpProfileInput
  hooks: readonly UserCreatedHook[]
}): Promise<{ user: AuthUser; profile: Profile }> {
  const user = await params.auth.signUp({ email: params.email, password: params.password, profile: params.profile })
  const profile = await createProfile(params.repo, user, params.profile)
  for (const hook of params.hooks) await hook({ repo: params.repo, user, profile })
  return { user, profile }
}
