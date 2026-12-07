import { buildBackupFile, importResultOf, importStages, planImport, type BackupRow, type ImportTableResult } from '../backup'
import { matchesRow, primaryKeyOf, stampCreate, stampDelete, stampUpdate } from '../common'
import { NotFoundError, type ListOptions, type Repository, type TableRepository } from '../repository'
import { BACKUP_TABLES, type BackupFile, type CreateInput, type ImportMode, type RowOf, type TableName, type UpdateInput } from '../types'
import { LocalDatabase } from './db'

class LocalTable<N extends TableName, T extends RowOf<N>> implements TableRepository<N, T> {
  constructor(
    private readonly db: LocalDatabase,
    private readonly name: N,
    private readonly userId: () => Promise<string>,
  ) {}

  private get store() {
    return this.db.rows(this.name)
  }

  async list(options: ListOptions<T> = {}): Promise<T[]> {
    const userId = await this.userId()
    const rows = (await this.store.toArray()) as unknown as T[]
    return rows.filter((r) => r.user_id === userId && matchesRow(r, options))
  }

  async get(id: string, options: { includeDeleted?: boolean } = {}): Promise<T | undefined> {
    return this.readRow(id, await this.userId(), options)
  }

  /** IndexedDB 작업만 하는 조회 (트랜잭션 안에서 다른 비동기 작업을 섞지 않기 위해 분리) */
  private async readRow(id: string, userId: string, options: { includeDeleted?: boolean }): Promise<T | undefined> {
    const row = (await this.store.get(id)) as T | undefined
    if (!row || row.user_id !== userId) return undefined
    return matchesRow(row, options) ? row : undefined
  }

  async create(input: CreateInput<N, T>): Promise<T> {
    const row = stampCreate<N, T>(this.name, input, await this.userId())
    await this.store.add(row as unknown as Record<string, unknown>)
    return row
  }

  async update(id: string, patch: UpdateInput<N, T>, options: { expectedVersion?: number } = {}): Promise<T> {
    const userId = await this.userId()
    return this.db.transaction('rw', this.store, async () => {
      const existing = await this.readRow(id, userId, {})
      if (!existing) throw new NotFoundError(this.name, id)
      const next = stampUpdate<N, T>(this.name, existing, patch, options)
      await this.store.put(next as unknown as Record<string, unknown>)
      return next
    })
  }

  async softDelete(id: string): Promise<T> {
    const userId = await this.userId()
    return this.db.transaction('rw', this.store, async () => {
      const existing = await this.readRow(id, userId, { includeDeleted: true })
      if (!existing) throw new NotFoundError(this.name, id)
      const next = stampDelete(existing)
      await this.store.put(next as unknown as Record<string, unknown>)
      return next
    })
  }
}

export class LocalRepo implements Repository {
  readonly mode = 'local' as const
  private readonly db: LocalDatabase
  private readonly getUserId: () => Promise<string>

  /** getUserId: 로그인한 사용자 ID (인증 서비스가 준다). 로그인 전이면 오류를 던진다. */
  constructor(options: { getUserId: () => Promise<string>; db?: LocalDatabase }) {
    this.db = options.db ?? new LocalDatabase()
    this.getUserId = options.getUserId
  }

  async currentUserId(): Promise<string> {
    return this.getUserId()
  }

  table<N extends TableName, T extends RowOf<N> = RowOf<N>>(name: N): TableRepository<N, T> {
    // 기본키 등록 여부 확인 (잘못된 테이블 이름을 일찍 잡는다)
    primaryKeyOf(name)
    return new LocalTable<N, T>(this.db, name, () => this.currentUserId())
  }

  /** 이 사용자의 행 전체 (삭제된 행 포함) */
  private async userRows(table: TableName, userId: string): Promise<BackupRow[]> {
    return (await this.db.rows(table).where('user_id').equals(userId).toArray()) as BackupRow[]
  }

  async exportAll(): Promise<BackupFile> {
    const userId = await this.getUserId()
    const tables: Partial<Record<TableName, Record<string, unknown>[]>> = {}
    await this.db.transaction('r', BACKUP_TABLES.map((t) => this.db.rows(t)), async () => {
      for (const table of BACKUP_TABLES) tables[table] = await this.userRows(table, userId)
    })
    return buildBackupFile(tables)
  }

  /** 한 트랜잭션으로 가져온다: 중간에 실패하면 아무것도 바뀌지 않는다. */
  async importAll(file: BackupFile, mode: ImportMode): Promise<ImportTableResult[]> {
    const userId = await this.getUserId()
    return this.db.transaction('rw', BACKUP_TABLES.map((t) => this.db.rows(t)), async () => {
      const existing: Partial<Record<TableName, BackupRow[]>> = {}
      for (const table of BACKUP_TABLES) existing[table] = await this.userRows(table, userId)
      const plans = planImport({ file, existing, mode, userId })
      for (const { table, plan } of plans) {
        if (plan.softDeletes.length) await this.db.rows(table).bulkPut(plan.softDeletes)
        for (const stage of importStages(table, plan.upserts)) await this.db.rows(table).bulkPut(stage)
      }
      return importResultOf(plans)
    })
  }
}
