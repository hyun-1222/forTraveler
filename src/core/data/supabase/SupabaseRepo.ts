import type { SupabaseClient } from '@supabase/supabase-js'
import { primaryKeyOf, stampCreate, stampDelete, stampUpdate } from '../common'
import { ConflictError, NotFoundError, NotImplementedError, type ListOptions, type Repository, type TableRepository } from '../repository'
import type { BackupFile, CreateInput, ImportMode, RowOf, TableName, UpdateInput } from '../types'

/**
 * 서버 모드 저장소 (Supabase). 뼈대만 있고, 테이블·RLS 는 9단계 마이그레이션에서 만든다.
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

  async exportAll(): Promise<BackupFile> {
    throw new NotImplementedError('JSON 내보내기 (3단계)')
  }

  async importAll(_file: BackupFile, _mode: ImportMode): Promise<void> {
    throw new NotImplementedError('JSON 가져오기 (3단계)')
  }
}
