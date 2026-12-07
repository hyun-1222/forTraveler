import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase 접속 정보는 .env.local 에서만 읽는다(소스·커밋에 키를 넣지 않는다).
 * 두 값이 모두 있어야 서버 모드.
 */
export function readSupabaseEnv(env: Record<string, string | undefined> = import.meta.env): {
  url: string
  anonKey: string
} | null {
  const url = env.VITE_SUPABASE_URL?.trim()
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim()
  return url && anonKey ? { url, anonKey } : null
}

let client: SupabaseClient | null = null

export function getSupabaseClient(config: { url: string; anonKey: string }): SupabaseClient {
  client ??= createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  })
  return client
}
