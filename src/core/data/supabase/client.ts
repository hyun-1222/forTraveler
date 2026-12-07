import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export interface SupabaseConfig {
  url: string
  anonKey: string
}

/**
 * Supabase 접속 정보는 .env.local 에서만 읽는다(소스·커밋에 키를 넣지 않는다).
 * 두 값이 모두 있고 URL 이 http(s) 주소여야 서버 모드. 아니면 null → 로컬 모드.
 */
export function readSupabaseEnv(env: Record<string, string | undefined> = import.meta.env): SupabaseConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim()
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim()
  if (!url || !anonKey) return null
  if (!/^https?:\/\/[^\s]+$/.test(url)) {
    console.warn('[forTraveler] VITE_SUPABASE_URL 이 올바른 주소가 아니어서 로컬 모드로 실행합니다.')
    return null
  }
  return { url, anonKey }
}

let client: SupabaseClient | null = null

/** 앱 전체가 함께 쓰는 Supabase 클라이언트 하나 (인증·데이터 공용). 로그인 상태는 브라우저에 유지된다. */
export function getSupabaseClient(config: SupabaseConfig): SupabaseClient {
  client ??= createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })
  return client
}
