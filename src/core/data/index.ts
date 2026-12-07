import { LocalRepo } from './local/LocalRepo'
import type { Repository } from './repository'
import { SupabaseRepo } from './supabase/SupabaseRepo'
import { getSupabaseClient, readSupabaseEnv } from './supabase/client'
import type { DataMode } from './types'

/** 환경변수에 Supabase URL·anon key 가 있으면 서버 모드, 없으면 로컬 모드 */
export function detectDataMode(env?: Record<string, string | undefined>): DataMode {
  return readSupabaseEnv(env) ? 'server' : 'local'
}

/**
 * 현재 모드의 저장소를 만든다.
 * getUserId 는 인증 서비스가 주는 '로그인한 사용자 ID' (저장소는 인증 방식을 모른다).
 */
export function createRepository(options: { getUserId: () => Promise<string> }): Repository {
  const config = readSupabaseEnv()
  return config
    ? new SupabaseRepo(getSupabaseClient(config), options.getUserId)
    : new LocalRepo({ getUserId: options.getUserId })
}

export {
  BACKUP_SCHEMA_VERSION,
  BackupImportError,
  backupFileName,
  parseBackupFile,
  summarizeBackup,
  type BackupTableSummary,
  type ImportTableResult,
  type ParseBackupResult,
} from './backup'
export { newId, nowIso } from './common'
export { LocalDatabase } from './local/db'
export { LocalRepo } from './local/LocalRepo'
export { RepoProvider, useRepo } from './RepoContext'
export {
  ConflictError,
  NotFoundError,
  NotImplementedError,
  type ListOptions,
  type Repository,
  type TableRepository,
} from './repository'
export { getSupabaseClient, readSupabaseEnv, type SupabaseConfig } from './supabase/client'
export {
  BACKUP_TABLES,
  COMMON_COLUMN_NAMES,
  TABLE_LABELS,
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
