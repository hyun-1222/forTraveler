import type { ImportTableResult } from './backup'
import type { BackupFile, CreateInput, DataMode, ImportMode, RowOf, TableName, UpdateInput } from './types'

/**
 * 화면은 DB 를 직접 부르지 않고 이 인터페이스만 쓴다. (화면 → 훅 → Repository → 구현체)
 * 구현체: SupabaseRepo(서버), LocalRepo(IndexedDB/Dexie).
 *
 * 쓰기는 "변경 1건 = 메서드 호출 1회" 단위로만 한다.
 * (2차 오프라인 동기화 때 이 호출을 대기열에 쌓기만 하면 되도록)
 */
export interface TableRepository<N extends TableName, T extends RowOf<N>> {
  /** 삭제되지 않은 행 목록. where 는 컬럼 값이 모두 같은 행만 고른다. */
  list(options?: ListOptions<T>): Promise<T[]>
  /** 기본키로 한 행. 없거나 삭제됐으면 undefined (includeDeleted 면 삭제된 행도) */
  get(id: string, options?: { includeDeleted?: boolean }): Promise<T | undefined>
  /** 새 행. 공통 컬럼(user_id, version=1, created_at, updated_at, deleted_at=null)과 UUID 는 저장소가 채운다. */
  create(input: CreateInput<N, T>): Promise<T>
  /**
   * 행 수정. version 을 1 올리고 updated_at 을 갱신한다.
   * expectedVersion 을 주면 저장된 version 과 다를 때 ConflictError.
   */
  update(id: string, patch: UpdateInput<N, T>, options?: { expectedVersion?: number }): Promise<T>
  /** 소프트 삭제: deleted_at 을 채우고 version 을 1 올린다. */
  softDelete(id: string): Promise<T>
}

export interface ListOptions<T> {
  where?: Partial<T>
  includeDeleted?: boolean
}

export interface Repository {
  readonly mode: DataMode
  /** 현재 사용자 ID (로컬 모드는 이 브라우저의 로컬 사용자) */
  currentUserId(): Promise<string>
  /** 테이블별 저장소. 행 타입 T 는 각 기능 모듈이 정의한다. */
  table<N extends TableName, T extends RowOf<N> = RowOf<N>>(name: N): TableRepository<N, T>
  /** 사용자 데이터 전체(BACKUP_TABLES, 삭제된 행 포함)를 백업 파일로 */
  exportAll(): Promise<BackupFile>
  /**
   * 백업 파일 가져오기. merge: 기본키 기준 updated_at 최신 우선 / replace: 파일 내용으로 전체 교체.
   * 파일이 잘못됐거나 결과가 규칙을 어기면 BackupImportError (아무것도 바꾸지 않음).
   * 돌려주는 값: 테이블별 추가·덮어쓰기·건너뜀·삭제 건수.
   */
  importAll(file: BackupFile, mode: ImportMode): Promise<ImportTableResult[]>
}

/** 수정하려는 행이 그 사이 다른 곳에서 바뀐 경우 */
export class ConflictError extends Error {
  constructor(
    readonly table: TableName,
    readonly id: string,
    readonly expectedVersion: number,
    readonly actualVersion: number,
  ) {
    super(`${table}/${id}: version 이 ${expectedVersion} 이 아니라 ${actualVersion} 입니다.`)
    this.name = 'ConflictError'
  }
}

export class NotFoundError extends Error {
  constructor(
    readonly table: TableName,
    readonly id: string,
  ) {
    super(`${table}/${id}: 행을 찾을 수 없습니다.`)
    this.name = 'NotFoundError'
  }
}

export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`${what}: 아직 구현되지 않았습니다.`)
    this.name = 'NotImplementedError'
  }
}
