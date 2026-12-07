import { getSupabaseClient, readSupabaseEnv } from '@/core/data'
import { LocalAuth } from './local/LocalAuth'
import { SupabaseAuth } from './supabase/SupabaseAuth'
import { AuthError, type AuthService } from './types'

/** 현재 모드의 인증 서비스: Supabase 키가 있으면 Supabase Auth, 없으면 로컬 계정 */
export function createAuthService(): AuthService {
  const config = readSupabaseEnv()
  return config ? new SupabaseAuth(getSupabaseClient(config)) : new LocalAuth()
}

/** 저장소에 넘길 '로그인한 사용자 ID' 함수. 로그인 전이면 오류 */
export function userIdGetter(auth: AuthService): () => Promise<string> {
  return async () => {
    const user = await auth.getUser()
    if (!user) throw new AuthError('not_signed_in')
    return user.user_id
  }
}
