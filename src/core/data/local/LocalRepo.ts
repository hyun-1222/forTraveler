import { matchesRow, newId, primaryKeyOf, stampCreate, stampDelete, stampUpdate } from '../common'
import { NotFoundError, NotImplementedError, type ListOptions, type Repository, type TableRepository } from '../repository'
import type { BackupFile, CreateInput, ImportMode, RowOf, TableName, UpdateInput } from '../types'
import { LocalDatabase } from './db'

const LOCAL_USER_KEY = 'fortraveler.local_user_id'

/**
 * 로컬 모드의 사용자 ID. 가입·로그인(2단계) 전까지 이 브라우저에서 한 번 만든 UUID 를 쓴다.
 */
export function getLocalUserId(): string {
  try {
    const saved = localStorage.getItem(LOCAL_USER_KEY)
    if (saved) return saved
    const id = newId()
    localStorage.setItem(LOCAL_USER_KEY, id)
    return id
  } catch {
    return newId()
  }
}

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
  private readonly userId: string

  constructor(options: { db?: LocalDatabase; userId?: string } = {}) {
    this.db = options.db ?? new LocalDatabase()
    this.userId = options.userId ?? getLocalUserId()
  }

  async currentUserId(): Promise<string> {
    return this.userId
  }

  table<N extends TableName, T extends RowOf<N> = RowOf<N>>(name: N): TableRepository<N, T> {
    // 기본키 등록 여부 확인 (잘못된 테이블 이름을 일찍 잡는다)
    primaryKeyOf(name)
    return new LocalTable<N, T>(this.db, name, () => this.currentUserId())
  }

  async exportAll(): Promise<BackupFile> {
    throw new NotImplementedError('JSON 내보내기 (3단계)')
  }

  async importAll(_file: BackupFile, _mode: ImportMode): Promise<void> {
    throw new NotImplementedError('JSON 가져오기 (3단계)')
  }
}
