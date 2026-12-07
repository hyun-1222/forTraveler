import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { BACKUP_SCHEMA_VERSION, BackupImportError, parseBackupFile, planTableImport, summarizeBackup } from './backup'
import { newId } from './common'
import { LocalDatabase } from './local/db'
import { LocalRepo } from './local/LocalRepo'
import { TABLE_PRIMARY_KEYS, type BackupFile, type CommonColumns, type TableName } from './types'

interface Wallet extends CommonColumns {
  wallet_id: string
  wallet_name: string
  wallet_type: string
  is_default: boolean
  sort_order: number
}
interface Category extends CommonColumns {
  category_id: string
  parent_category_id: string | null
  category_name: string
  icon: string | null
  is_default: boolean
  sort_order: number
}

function setup(userId = newId()) {
  const repo = new LocalRepo({ getUserId: async () => userId, db: new LocalDatabase(`test-${newId()}`) })
  return { repo, userId }
}

/** 프로필 + 지갑 2개(하나는 삭제) + 대그룹 1개와 소그룹 1개 */
async function seed(repo: LocalRepo, userId: string) {
  await repo.table('profiles').create({ user_id: userId, email: 'a@example.com', nickname: '여행자', country_code: 'KR', base_currency: 'KRW' } as never)
  const wallets = repo.table<'budget_wallets', Wallet>('budget_wallets')
  await wallets.create({ wallet_name: '현금', wallet_type: 'cash', is_default: true, sort_order: 0 })
  const gone = await wallets.create({ wallet_name: '옛 카드', wallet_type: 'card', is_default: false, sort_order: 1 })
  await wallets.softDelete(gone.wallet_id)
  const categories = repo.table<'budget_categories', Category>('budget_categories')
  const food = await categories.create({ parent_category_id: null, category_name: '식비', icon: 'food', is_default: true, sort_order: 0 })
  await categories.create({ parent_category_id: food.category_id, category_name: '라멘', icon: null, is_default: false, sort_order: 0 })
}

/** 비교용: 테이블별 행을 기본키 순으로 */
const sortRows = (file: BackupFile) =>
  Object.fromEntries(
    (Object.keys(file.tables) as TableName[]).map((t) => {
      const pk = TABLE_PRIMARY_KEYS[t]
      return [t, [...(file.tables[t] ?? [])].sort((a, b) => String(a[pk]).localeCompare(String(b[pk])))]
    }),
  )

describe('JSON 백업', () => {
  it('내보내기 형태: schemaVersion, exportedAt, 테이블별 행 (삭제된 행 포함)', async () => {
    const { repo, userId } = setup()
    await seed(repo, userId)
    const file = await repo.exportAll()
    expect(file.schemaVersion).toBe(BACKUP_SCHEMA_VERSION)
    expect(Date.parse(file.exportedAt)).not.toBeNaN()
    expect(Object.keys(file.tables)).toEqual(['profiles', 'budget_wallets', 'budget_categories'])
    expect(file.tables.budget_wallets).toHaveLength(2)
    expect(summarizeBackup(file)).toEqual([
      { table: 'profiles', label: '프로필', count: 1, deleted: 0 },
      { table: 'budget_wallets', label: '내 지갑', count: 1, deleted: 1 },
      { table: 'budget_categories', label: '지출 카테고리', count: 2, deleted: 0 },
    ])
  })

  it('내보내기 → (JSON 파일) → 새 저장소로 가져오기 → 다시 내보내기: 데이터가 같다', async () => {
    const { repo, userId } = setup()
    await seed(repo, userId)
    const exported = await repo.exportAll()
    const json = JSON.parse(JSON.stringify(exported))

    const parsed = parseBackupFile(json)
    expect(parsed.ok).toBe(true)
    const target = setup(userId).repo
    const result = await target.importAll(json, 'merge')
    expect(result.map((r) => [r.table, r.inserted, r.updated, r.skipped, r.deleted])).toEqual([
      ['profiles', 1, 0, 0, 0],
      ['budget_wallets', 2, 0, 0, 0],
      ['budget_categories', 2, 0, 0, 0],
    ])
    // 같은 파일을 한 번 더 병합하면 모두 '그대로'
    expect((await target.importAll(json, 'merge')).map((r) => r.skipped)).toEqual([1, 2, 2])
    const again = await target.exportAll()
    expect(sortRows(again)).toEqual(sortRows(exported))
  })

  it('전체 교체로 다른 저장소에 가져와도 같고, 원래 있던 행은 소프트 삭제된다', async () => {
    const { repo, userId } = setup()
    await seed(repo, userId)
    const exported = await repo.exportAll()

    const { repo: target } = setup(userId)
    const other = await target.table<'budget_wallets', Wallet>('budget_wallets').create({
      wallet_name: '다른 지갑', wallet_type: 'cash', is_default: true, sort_order: 0,
    })
    await target.importAll(exported, 'replace')
    expect((await target.table<'budget_wallets', Wallet>('budget_wallets').list()).map((w) => w.wallet_name)).toEqual(['현금'])
    expect(await target.table('budget_wallets').get(other.wallet_id, { includeDeleted: true })).toMatchObject({ deleted_at: expect.any(String) })
  })

  it('다른 사용자의 백업도 현재 사용자 행으로 가져온다 (프로필 이메일은 현재 계정 것)', async () => {
    const a = setup()
    await seed(a.repo, a.userId)
    const exported = await a.repo.exportAll()

    const b = setup()
    await b.repo.table('profiles').create({ user_id: b.userId, email: 'b@example.com', nickname: 'B', country_code: 'JP', base_currency: 'JPY' } as never)
    await b.repo.importAll(exported, 'replace')
    const profile = (await b.repo.table('profiles').get(b.userId)) as unknown as Record<string, unknown>
    expect(profile).toMatchObject({ user_id: b.userId, email: 'b@example.com', nickname: '여행자', base_currency: 'KRW' })
    const wallets = await b.repo.table('budget_wallets').list()
    expect(wallets.every((w) => w.user_id === b.userId)).toBe(true)
  })

  it('병합: 기본키가 같으면 updated_at 이 최신인 쪽이 남는다', () => {
    const base = { user_id: 'U1', version: 1, created_at: '2026-01-01T00:00:00Z', deleted_at: null, is_default: false, sort_order: 0, wallet_type: 'cash' }
    const existing = [
      { ...base, wallet_id: 'W1', wallet_name: '기존-최신', updated_at: '2026-03-01T00:00:00Z', version: 3 },
      { ...base, wallet_id: 'W2', wallet_name: '기존-옛것', updated_at: '2026-01-01T00:00:00Z' },
      { ...base, wallet_id: 'W3', wallet_name: '파일에 없음', updated_at: '2026-01-01T00:00:00Z' },
    ]
    const incoming = [
      { ...base, wallet_id: 'W1', wallet_name: '파일-옛것', updated_at: '2026-02-01T00:00:00Z' },
      { ...base, wallet_id: 'W2', wallet_name: '파일-최신', updated_at: '2026-02-01T00:00:00Z', version: 2 },
      { ...base, wallet_id: 'W4', wallet_name: '새 행', updated_at: '2026-02-01T00:00:00Z', user_id: 'OTHER' },
    ]
    const merge = planTableImport({ table: 'budget_wallets', existing, incoming, mode: 'merge', userId: 'U1', now: 'NOW' })
    expect(merge).toMatchObject({ inserted: 1, updated: 1, skipped: 1, softDeletes: [] })
    expect(merge.upserts.map((r) => [r.wallet_id, r.wallet_name, r.user_id, r.version])).toEqual([
      ['W2', '파일-최신', 'U1', 2],
      ['W4', '새 행', 'U1', 1],
    ])

    const replace = planTableImport({ table: 'budget_wallets', existing, incoming, mode: 'replace', userId: 'U1', now: 'NOW' })
    expect(replace.upserts.map((r) => r.wallet_name)).toEqual(['파일-옛것', '파일-최신', '새 행'])
    // 덮어쓸 때 version 은 기존보다 커진다
    expect(replace.upserts[0]!.version).toBe(4)
    expect(replace.softDeletes.map((r) => [r.wallet_id, r.deleted_at])).toEqual([['W3', 'NOW']])
  })

  it('잘못된 파일은 거부한다', () => {
    expect(parseBackupFile(null).ok).toBe(false)
    expect(parseBackupFile({ foo: 1 }).ok).toBe(false)
    expect(parseBackupFile({ schemaVersion: 999, exportedAt: 'x', tables: {} })).toMatchObject({ ok: false, error: expect.stringMatching('새로운 버전') })
    expect(parseBackupFile({ schemaVersion: 1, exportedAt: 'x', tables: { secrets: [] } })).toMatchObject({ ok: false, error: expect.stringMatching('알 수 없는 테이블') })
    const row = { version: 1, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', deleted_at: null }
    expect(parseBackupFile({ schemaVersion: 1, exportedAt: 'x', tables: { budget_wallets: [row] } })).toMatchObject({ ok: false, error: expect.stringMatching('기본키') })
    expect(parseBackupFile({ schemaVersion: 1, exportedAt: 'x', tables: { budget_wallets: [{ ...row, wallet_id: 'W1' }, { ...row, wallet_id: 'W1' }] } })).toMatchObject({ ok: false, error: expect.stringMatching('중복') })
    expect(parseBackupFile({ schemaVersion: 1, exportedAt: 'x', tables: { budget_wallets: [{ ...row, wallet_id: 'W1' }] } }).ok).toBe(true)
  })

  it('병합 결과 대그룹이 10개를 넘으면 아무것도 바꾸지 않고 거부한다', async () => {
    const { repo, userId } = setup()
    const categories = repo.table<'budget_categories', Category>('budget_categories')
    for (let i = 0; i < 8; i++) await categories.create({ parent_category_id: null, category_name: `A${i}`, icon: 'etc', is_default: true, sort_order: i })
    const exported = await repo.exportAll()

    const other = setup(userId).repo
    const mine = other.table<'budget_categories', Category>('budget_categories')
    for (let i = 0; i < 8; i++) await mine.create({ parent_category_id: null, category_name: `B${i}`, icon: 'etc', is_default: true, sort_order: i })

    await expect(other.importAll(exported, 'merge')).rejects.toThrow(BackupImportError)
    expect(await mine.list()).toHaveLength(8)
    // 전체 교체는 기존 대그룹을 지우므로 된다
    await other.importAll(exported, 'replace')
    expect((await mine.list()).map((c) => c.category_name).sort()).toEqual(['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'])
  })
})
