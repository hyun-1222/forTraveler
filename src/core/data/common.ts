import { v4 as uuidv4 } from 'uuid'
import { ConflictError } from './repository'
import { TABLE_PRIMARY_KEYS, type CommonColumns, type CreateInput, type RowOf, type TableName, type UpdateInput } from './types'

/**
 * 두 구현체(LocalRepo, SupabaseRepo)가 함께 쓰는 공통 처리.
 * 공통 컬럼 채우기, UUID 생성, version 증가, 소프트 삭제는 모두 여기서만 한다.
 */

/** 클라이언트에서 만드는 UUID v4 */
export function newId(): string {
  return uuidv4()
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function primaryKeyOf<N extends TableName>(table: N) {
  return TABLE_PRIMARY_KEYS[table]
}

/** 새 행: 기본키(없으면 UUID), user_id, version=1, created_at=updated_at=지금, deleted_at=null */
export function stampCreate<N extends TableName, T extends RowOf<N>>(
  table: N,
  input: CreateInput<N, T>,
  userId: string,
  now: string = nowIso(),
): T {
  const pk = primaryKeyOf(table)
  const given = (input as Record<string, unknown>)[pk]
  return {
    ...input,
    [pk]: typeof given === 'string' && given ? given : newId(),
    // profiles 는 기본키가 user_id 다: 넘겨준 값이 없으면 현재 사용자 ID 가 기본키가 된다
    user_id: pk === 'user_id' && typeof given === 'string' && given ? given : userId,
    version: 1,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  } as unknown as T
}

/** 수정: 공통 컬럼·기본키는 patch 에서 무시하고 version +1, updated_at=지금 */
export function stampUpdate<N extends TableName, T extends RowOf<N>>(
  table: N,
  existing: T,
  patch: UpdateInput<N, T>,
  options: { expectedVersion?: number; now?: string } = {},
): T {
  const pk = primaryKeyOf(table)
  const id = (existing as Record<string, unknown>)[pk] as string
  if (options.expectedVersion !== undefined && options.expectedVersion !== existing.version) {
    throw new ConflictError(table, id, options.expectedVersion, existing.version)
  }
  const safePatch = { ...(patch as Record<string, unknown>) }
  for (const key of [pk, 'user_id', 'version', 'created_at', 'updated_at', 'deleted_at']) delete safePatch[key]
  return {
    ...existing,
    ...safePatch,
    version: existing.version + 1,
    updated_at: options.now ?? nowIso(),
  }
}

/** 소프트 삭제: deleted_at=지금, version +1. 이미 삭제된 행은 그대로 돌려준다. */
export function stampDelete<T extends CommonColumns>(existing: T, now: string = nowIso()): T {
  if (existing.deleted_at) return existing
  return { ...existing, deleted_at: now, updated_at: now, version: existing.version + 1 }
}

/** where 조건(컬럼 값이 모두 같음)과 삭제 여부로 거른다 */
export function matchesRow<T extends CommonColumns>(
  row: T,
  options: { where?: Partial<T>; includeDeleted?: boolean } = {},
): boolean {
  if (!options.includeDeleted && row.deleted_at) return false
  if (!options.where) return true
  return Object.entries(options.where).every(([k, v]) => (row as Record<string, unknown>)[k] === v)
}
