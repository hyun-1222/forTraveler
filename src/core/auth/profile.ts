import type { CommonColumns, Repository } from '@/core/data'
import type { AuthService, AuthUser, SignUpProfileInput } from './types'

/** profiles 행 (PRD '데이터 모델' > profiles). 기본키는 user_id */
export interface Profile extends CommonColumns {
  email: string
  nickname: string
  country_code: string
  base_currency: string
}

export function profilesTable(repo: Repository) {
  return repo.table<'profiles', Profile>('profiles')
}

export async function getProfile(repo: Repository, user: AuthUser): Promise<Profile | null> {
  return (await profilesTable(repo).get(user.user_id)) ?? null
}

export async function createProfile(repo: Repository, user: AuthUser, input: SignUpProfileInput): Promise<Profile> {
  return profilesTable(repo).create({
    user_id: user.user_id,
    email: user.email,
    nickname: input.nickname,
    country_code: input.country_code,
    base_currency: input.base_currency,
  })
}

/**
 * 로그인한 사용자의 프로필. 없으면(가입 직후 저장이 실패한 경우) 가입 정보로 다시 만든다.
 * 가입 정보도 없으면 null.
 */
export async function ensureProfile(repo: Repository, auth: AuthService, user: AuthUser): Promise<Profile | null> {
  const existing = await getProfile(repo, user)
  if (existing) return existing
  const meta = await auth.signUpMetadata()
  return meta ? createProfile(repo, user, meta) : null
}

/** 프로필 수정 (닉네임·국적·기준통화). 기준통화를 바꿔도 이미 만든 여행은 그대로다(여행마다 base_currency 를 따로 가진다). */
export async function updateProfile(
  repo: Repository,
  profile: Pick<Profile, 'user_id' | 'version'>,
  patch: Pick<Profile, 'nickname' | 'country_code' | 'base_currency'>,
): Promise<Profile> {
  return profilesTable(repo).update(profile.user_id, patch, { expectedVersion: profile.version })
}
