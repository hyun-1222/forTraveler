import type { SupabaseClient } from '@supabase/supabase-js'
import { buildBackupFile, importResultOf, importStages, planImport, type BackupRow, type ImportTableResult } from '../backup'
import { primaryKeyOf, stampCreate, stampDelete, stampUpdate } from '../common'
import { ConflictError, NotFoundError, type ListOptions, type Repository, type TableRepository } from '../repository'
import { BACKUP_TABLES, type BackupFile, type CreateInput, type ImportMode, type RowOf, type TableName, type UpdateInput } from '../types'

/** 한 번에 읽는 행 수 (Supabase 기본 최대 1000행) */
const PAGE_SIZE = 1000

/**
 * 서버 모드 저장소 (Supabase). 테이블·RLS 는 supabase/migrations 의 SQL 로 만든다.
 * 공통 컬럼은 클라이언트(common.ts)에서 채워 보내므로 로컬 모드와 같은 행이 저장된다.
 * RLS 가 user_id = auth.uid() 인 행만 보여주므로 여기서는 user_id 로 거르지 않는다.
 */
class SupabaseTable<N extends TableName, T extends RowOf<N>> implements TableRepository<N, T> {
  constructor(
    private readonly client: SupabaseClient,
    private readonly name: N,
    private readonly userId: () => Promise<string>,
  ) {}

  private get pk(): string {
    return primaryKeyOf(this.name)
  }

  async list(options: ListOptions<T> = {}): Promise<T[]> {
    let query = this.client.from(this.name).select('*')
    if (options.where) query = query.match(options.where as Record<string, unknown>)
    if (!options.includeDeleted) query = query.is('deleted_at', null)
    const { data, error } = await query
    if (error) throw error
    return (data ?? []) as T[]
  }

  async get(id: string, options: { includeDeleted?: boolean } = {}): Promise<T | undefined> {
    let query = this.client.from(this.name).select('*').eq(this.pk, id)
    if (!options.includeDeleted) query = query.is('deleted_at', null)
    const { data, error } = await query.maybeSingle()
    if (error) throw error
    return (data ?? undefined) as T | undefined
  }

  async create(input: CreateInput<N, T>): Promise<T> {
    const row = stampCreate<N, T>(this.name, input, await this.userId())
    const { data, error } = await this.client.from(this.name).insert(row).select('*').single()
    if (error) throw error
    return data as T
  }

  async update(id: string, patch: UpdateInput<N, T>, options: { expectedVersion?: number } = {}): Promise<T> {
    const existing = await this.get(id)
    if (!existing) throw new NotFoundError(this.name, id)
    const next = stampUpdate<N, T>(this.name, existing, patch, options)
    // 읽은 뒤 다른 곳에서 바뀌었으면 0행이 갱신된다 (낙관적 잠금)
    const { data, error } = await this.client
      .from(this.name)
      .update(next)
      .eq(this.pk, id)
      .eq('version', existing.version)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      const latest = await this.get(id, { includeDeleted: true })
      if (!latest) throw new NotFoundError(this.name, id)
      throw new ConflictError(this.name, id, existing.version, latest.version)
    }
    return data as T
  }

  async softDelete(id: string): Promise<T> {
    const existing = await this.get(id, { includeDeleted: true })
    if (!existing) throw new NotFoundError(this.name, id)
    const next = stampDelete(existing)
    const { data, error } = await this.client.from(this.name).update(next).eq(this.pk, id).select('*').single()
    if (error) throw error
    return data as T
  }
}

export class SupabaseRepo implements Repository {
  readonly mode = 'server' as const

  /** getUserId: 로그인한 사용자 ID (인증 서비스가 준다). 로그인 전이면 오류를 던진다. */
  constructor(
    private readonly client: SupabaseClient,
    private readonly getUserId: () => Promise<string>,
  ) {}

  async currentUserId(): Promise<string> {
    return this.getUserId()
  }

  table<N extends TableName, T extends RowOf<N> = RowOf<N>>(name: N): TableRepository<N, T> {
    return new SupabaseTable<N, T>(this.client, name, () => this.currentUserId())
  }

  /** 이 사용자의 행 전체 (삭제된 행 포함, RLS 가 본인 행만 돌려준다) */
  private async userRows(table: TableName): Promise<BackupRow[]> {
    const pk = primaryKeyOf(table)
    const rows: BackupRow[] = []
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await this.client
        .from(table)
        .select('*')
        .order(pk)
        .range(from, from + PAGE_SIZE - 1)
      if (error) throw error
      rows.push(...((data ?? []) as BackupRow[]))
      if (!data || data.length < PAGE_SIZE) return rows
    }
  }

  async exportAll(): Promise<BackupFile> {
    const tables: Partial<Record<TableName, Record<string, unknown>[]>> = {}
    for (const table of BACKUP_TABLES) tables[table] = await this.userRows(table)
    return buildBackupFile(tables)
  }

  /**
   * 계획을 모두 세우고 규칙을 검사한 뒤 저장한다(규칙 위반이면 아무것도 바꾸지 않는다).
   * 저장은 테이블 순서대로 upsert 하므로, 네트워크 오류로 중간에 멈추면 일부만 반영될 수 있다(다시 가져오면 맞춰진다).
   * 덮어쓴 행의 version·updated_at 은 DB 트리거(set_row_meta)가 다시 정한다.
   */
  async importAll(file: BackupFile, mode: ImportMode): Promise<ImportTableResult[]> {
    const userId = await this.getUserId()
    const existing: Partial<Record<TableName, BackupRow[]>> = {}
    for (const table of BACKUP_TABLES) existing[table] = await this.userRows(table)
    const plans = planImport({ file, existing, mode, userId })
    for (const { table, plan } of plans) {
      const pk = primaryKeyOf(table)
      for (const rows of [plan.softDeletes, ...importStages(table, plan.upserts)]) {
        if (!rows.length) continue
        const { error } = await this.client.from(table).upsert(rows, { onConflict: pk })
        if (error) throw error
      }
    }
    return importResultOf(plans)
  }
}
