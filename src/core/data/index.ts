import { LocalRepo } from './local/LocalRepo'
import type { Repository } from './repository'
import { SupabaseRepo } from './supabase/SupabaseRepo'
import { getSupabaseClient, readSupabaseEnv } from './supabase/client'
import type { DataMode } from './types'

/** 환경변수에 Supabase URL·anon key 가 있으면 서버 모드, 없으면 로컬 모드 */
export function detectDataMode(env?: Record<string, string | undefined>): DataMode {
  return readSupabaseEnv(env) ? 'server' : 'local'
}

export function createRepository(): Repository {
  const config = readSupabaseEnv()
  return config ? new SupabaseRepo(getSupabaseClient(config)) : new LocalRepo()
}

export { newId, nowIso } from './common'
export { RepoProvider, useRepo } from './RepoContext'
export {
  ConflictError,
  NotFoundError,
  NotImplementedError,
  type ListOptions,
  type Repository,
  type TableRepository,
} from './repository'
export {
  COMMON_COLUMN_NAMES,
  TABLE_NAMES,
  TABLE_PRIMARY_KEYS,
  type BackupFile,
  type CommonColumns,
  type CreateInput,
  type DataMode,
  type ImportMode,
  type PrimaryKeyOf,
  type RowOf,
  type TableName,
  type UpdateInput,
} from './types'
