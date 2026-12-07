import { z } from 'zod'
import { nowIso, primaryKeyOf } from './common'
import { BACKUP_TABLES, TABLE_LABELS, type BackupFile, type ImportMode, type TableName } from './types'

/**
 * JSON 백업 (PRD '설정 > 백업'). 파일 형태: { schemaVersion, exportedAt, tables: { 테이블명: [행...] } }
 * 검증·미리보기·가져오기 계획은 DB 와 무관한 순수 함수라서 두 구현체(LocalRepo, SupabaseRepo)가 함께 쓴다.
 */

/** 백업 파일 구조 버전. 컬럼 이름·의미가 바뀌는 변경을 하면 올리고 이전 버전 변환을 추가한다. */
export const BACKUP_SCHEMA_VERSION = 1

export type BackupRow = Record<string, unknown> & {
  user_id: string
  version: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

/** 행마다 반드시 있어야 하는 공통 컬럼. 나머지 컬럼은 그대로 둔다. */
const commonRowSchema = z.looseObject({
  version: z.number({ error: 'version 이 숫자가 아니에요.' }).int().min(1),
  created_at: z.string({ error: 'created_at 이 없어요.' }).refine((v) => !Number.isNaN(Date.parse(v)), {
    error: 'created_at 이 일시 형식이 아니에요.',
  }),
  updated_at: z.string({ error: 'updated_at 이 없어요.' }).refine((v) => !Number.isNaN(Date.parse(v)), {
    error: 'updated_at 이 일시 형식이 아니에요.',
  }),
  deleted_at: z.string().nullable().optional(),
})

const fileSchema = z.object({
  schemaVersion: z.number({ error: 'schemaVersion 이 없어요.' }).int().min(1),
  exportedAt: z.string({ error: 'exportedAt 이 없어요.' }),
  tables: z.record(z.string(), z.array(z.unknown(), { error: '테이블 값은 행 배열이어야 해요.' }), {
    error: 'tables 가 없어요.',
  }),
})

export type ParseBackupResult = { ok: true; file: BackupFile } | { ok: false; error: string }

/** 백업 파일(JSON.parse 결과)을 검증한다. 실패하면 화면에 보여줄 한국어 사유. */
export function parseBackupFile(input: unknown): ParseBackupResult {
  const parsed = fileSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: `forTraveler 백업 파일이 아니에요. (${parsed.error.issues[0]?.message})` }
  const { schemaVersion, exportedAt, tables } = parsed.data
  if (schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: '더 새로운 버전의 앱에서 만든 백업이에요. 앱을 업데이트한 뒤 가져와 주세요.' }
  }

  const out: BackupFile['tables'] = {}
  for (const [name, rows] of Object.entries(tables)) {
    if (!(BACKUP_TABLES as readonly string[]).includes(name)) {
      return { ok: false, error: `알 수 없는 테이블이 들어 있어요: ${name}` }
    }
    const table = name as TableName
    const pk = primaryKeyOf(table)
    const seen = new Set<string>()
    const valid: Record<string, unknown>[] = []
    for (const [i, raw] of rows.entries()) {
      const where = `${TABLE_LABELS[table]} ${i + 1}번째 행`
      const row = commonRowSchema.safeParse(raw)
      if (!row.success) return { ok: false, error: `${where}: ${row.error.issues[0]?.message}` }
      const id = (row.data as Record<string, unknown>)[pk]
      if (typeof id !== 'string' || !id) return { ok: false, error: `${where}: 기본키(${pk})가 없어요.` }
      if (seen.has(id)) return { ok: false, error: `${where}: 기본키(${pk})가 중복돼요.` }
      seen.add(id)
      valid.push({ ...row.data, deleted_at: row.data.deleted_at ?? null })
    }
    out[table] = valid
  }
  return { ok: true, file: { schemaVersion, exportedAt, tables: out } }
}

export interface BackupTableSummary {
  table: TableName
  label: string
  /** 삭제되지 않은 행 수 */
  count: number
  /** 삭제된 행 수 (동기화용으로 함께 들어 있음) */
  deleted: number
}

/** 가져오기 전 미리보기: 테이블별 건수 */
export function summarizeBackup(file: BackupFile): BackupTableSummary[] {
  return BACKUP_TABLES.map((table) => {
    const rows = file.tables[table] ?? []
    const deleted = rows.filter((r) => r.deleted_at).length
    return { table, label: TABLE_LABELS[table], count: rows.length - deleted, deleted }
  })
}

/** 내보내기 파일 만들기. tables 는 테이블별 사용자 행 전체(삭제된 행 포함). */
export function buildBackupFile(tables: Partial<Record<TableName, Record<string, unknown>[]>>, exportedAt = nowIso()): BackupFile {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    tables: Object.fromEntries(BACKUP_TABLES.map((t) => [t, tables[t] ?? []])),
  }
}

/** 내보내기 파일 이름: fortraveler-backup-20261207-1530.json */
export function backupFileName(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `fortraveler-backup-${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}.json`
}

export interface ImportPlan {
  /** 먼저 저장할 행: 소프트 삭제할 기존 행 (전체 교체). 먼저 지워야 대그룹 개수 제한에 걸리지 않는다 */
  softDeletes: BackupRow[]
  /** 그다음 저장할 행: 새 행과 덮어쓸 행. 기본키 기준 upsert */
  upserts: BackupRow[]
  inserted: number
  updated: number
  /** 병합에서 기존 행이 같거나 더 최신이라 건너뛴 수 */
  skipped: number
}

const time = (iso: string) => Date.parse(iso)

/**
 * 한 테이블의 가져오기 계획.
 * - 가져온 행의 user_id 는 현재 사용자로 바꾼다(다른 계정·로컬 모드의 백업도 가져올 수 있게). profiles 는 기본키도 user_id.
 * - merge  : 기본키가 같으면 updated_at 이 더 최신인 쪽을 남긴다. 파일에 없는 기존 행은 그대로.
 * - replace: 파일의 행으로 덮어쓰고, 파일에 없는 기존 행은 소프트 삭제한다(profiles 는 지우지 않는다).
 * 덮어쓸 때 version 은 기존보다 커지게 한다(동기화 때 '바뀐 행'으로 보이도록).
 */
export function planTableImport(params: {
  table: TableName
  existing: readonly BackupRow[]
  incoming: readonly Record<string, unknown>[]
  mode: ImportMode
  userId: string
  now?: string
}): ImportPlan {
  const { table, mode, userId } = params
  const now = params.now ?? nowIso()
  const pk = primaryKeyOf(table)
  const idOf = (row: Record<string, unknown>) => row[pk] as string
  const existingById = new Map(params.existing.map((r) => [idOf(r), r]))

  let incoming = params.incoming.map((r) => ({ ...r, user_id: userId, deleted_at: r.deleted_at ?? null }) as BackupRow)
  if (table === 'profiles') {
    // 프로필은 사용자당 한 행: 가장 최근 것만, 기본키·이메일은 현재 계정 것
    const latest = [...incoming].sort((a, b) => time(b.updated_at) - time(a.updated_at))[0]
    const current = existingById.get(userId)
    incoming = latest ? [{ ...latest, [pk]: userId, ...(current ? { email: current.email } : {}) }] : []
  }

  const plan: ImportPlan = { softDeletes: [], upserts: [], inserted: 0, updated: 0, skipped: 0 }
  const incomingIds = new Set<string>()
  for (const row of incoming) {
    const id = idOf(row)
    incomingIds.add(id)
    const old = existingById.get(id)
    if (!old) {
      plan.upserts.push(row)
      plan.inserted++
    } else if (mode === 'merge' && time(old.updated_at) >= time(row.updated_at)) {
      plan.skipped++
    } else {
      plan.upserts.push({ ...row, created_at: old.created_at, version: Math.max(row.version, old.version + 1) })
      plan.updated++
    }
  }

  if (mode === 'replace' && table !== 'profiles') {
    for (const old of params.existing) {
      if (incomingIds.has(idOf(old)) || old.deleted_at) continue
      plan.softDeletes.push({ ...old, deleted_at: now, updated_at: now, version: old.version + 1 })
    }
  }
  return plan
}

/** 대그룹 최대 개수 (budget_categories DB 트리거·가계부 모듈 규칙과 같은 값) */
const CATEGORY_GROUP_LIMIT = 10

/**
 * 가져온 뒤의 결과가 DB 규칙을 지키는지. 어긋나면 화면에 보여줄 사유, 괜찮으면 null.
 * (다른 계정의 백업을 병합하면 기본 카테고리가 겹쳐 대그룹이 10개를 넘을 수 있다)
 */
export function checkImportResult(table: TableName, existing: readonly BackupRow[], plan: ImportPlan): string | null {
  if (table !== 'budget_categories') return null
  const pk = primaryKeyOf(table)
  const result = new Map(existing.map((r) => [r[pk] as string, r]))
  for (const r of [...plan.softDeletes, ...plan.upserts]) result.set(r[pk] as string, r)
  const groups = [...result.values()].filter((r) => !r.deleted_at && !r.parent_category_id).length
  return groups > CATEGORY_GROUP_LIMIT
    ? `가져오면 지출 카테고리 대그룹이 ${groups}개가 되어 최대 ${CATEGORY_GROUP_LIMIT}개를 넘어요. '전체 교체'로 가져와 주세요.`
    : null
}

/** 가져오기 결과 (테이블별 건수) */
export interface ImportTableResult {
  table: TableName
  label: string
  /** 새로 추가한 행 */
  inserted: number
  /** 덮어쓴 행 */
  updated: number
  /** 병합에서 지금 데이터가 같거나 더 최신이라 건너뛴 행 */
  skipped: number
  /** 전체 교체에서 파일에 없어 지운 행 */
  deleted: number
}

export function importResultOf(plans: readonly { table: TableName; plan: ImportPlan }[]): ImportTableResult[] {
  return plans.map(({ table, plan }) => ({
    table,
    label: TABLE_LABELS[table],
    inserted: plan.inserted,
    updated: plan.updated,
    skipped: plan.skipped,
    deleted: plan.softDeletes.length,
  }))
}

/** 가져오기가 규칙 위반 등으로 실행되지 않았을 때 (아무것도 바뀌지 않음) */
export class BackupImportError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupImportError'
  }
}

/**
 * 가져올 행의 저장 순서. 같은 테이블 안에서 다른 행을 참조하는 경우(카테고리 소그룹 → 대그룹)
 * 부모를 먼저 저장하도록 단계로 나눈다.
 */
export function importStages(table: TableName, rows: readonly BackupRow[]): BackupRow[][] {
  if (table !== 'budget_categories') return rows.length ? [[...rows]] : []
  const groups = rows.filter((r) => !r.parent_category_id)
  const children = rows.filter((r) => r.parent_category_id)
  return [groups, children].filter((s) => s.length > 0)
}

/** 모든 테이블의 가져오기 계획을 세우고 규칙을 검사한다. 하나라도 어긋나면 BackupImportError (저장 전에) */
export function planImport(params: {
  file: BackupFile
  existing: Partial<Record<TableName, BackupRow[]>>
  mode: ImportMode
  userId: string
  now?: string
}): { table: TableName; plan: ImportPlan }[] {
  const checked = parseBackupFile(params.file)
  if (!checked.ok) throw new BackupImportError(checked.error)
  const now = params.now ?? nowIso()
  return BACKUP_TABLES.map((table) => {
    const existing = params.existing[table] ?? []
    const plan = planTableImport({
      table,
      existing,
      incoming: checked.file.tables[table] ?? [],
      mode: params.mode,
      userId: params.userId,
      now,
    })
    const problem = checkImportResult(table, existing, plan)
    if (problem) throw new BackupImportError(problem)
    return { table, plan }
  })
}
