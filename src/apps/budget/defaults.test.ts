import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { listCategories } from './categories/categoryService'
import { DEFAULT_CATEGORY_GROUPS, DEFAULT_WALLETS, ensureBudgetDefaults } from './defaults'
import { testRepo } from './shared/testRepo'
import { listWallets, renameWallet } from './wallets/walletService'

describe('가계부 기본값 만들기', () => {
  it('기본 지갑 2개(현금, 체크/신용카드)와 기본 대그룹 8개를 아이콘과 함께 만든다', async () => {
    const repo = testRepo()
    await ensureBudgetDefaults(repo)

    const wallets = await listWallets(repo)
    expect(wallets.map((w) => [w.wallet_name, w.wallet_type, w.is_default])).toEqual([
      ['현금', 'cash', true],
      ['체크/신용카드', 'card', true],
    ])

    const categories = await listCategories(repo)
    expect(categories).toHaveLength(8)
    expect(categories.every((c) => c.is_default && c.parent_category_id === null && c.icon)).toBe(true)
    expect(categories.map((c) => c.category_name).sort()).toEqual(
      ['숙소', '식비', '이동수단', '입장료', '액티비티', '쇼핑', '기타', '여행준비'].sort(),
    )
  })

  it('여러 번 불려도 중복으로 만들지 않는다', async () => {
    const repo = testRepo()
    expect(await ensureBudgetDefaults(repo)).toEqual({ wallets: 2, categories: 8 })
    expect(await ensureBudgetDefaults(repo)).toEqual({ wallets: 0, categories: 0 })
    await Promise.resolve(ensureBudgetDefaults(repo))
    expect(await listWallets(repo)).toHaveLength(DEFAULT_WALLETS.length)
    expect(await listCategories(repo)).toHaveLength(DEFAULT_CATEGORY_GROUPS.length)
  })

  it('기본 지갑 이름을 바꾼 뒤에 불려도 다시 만들지 않는다', async () => {
    const repo = testRepo()
    await ensureBudgetDefaults(repo)
    const [cash] = await listWallets(repo)
    await renameWallet(repo, cash!, '내 현금')
    await ensureBudgetDefaults(repo)
    expect((await listWallets(repo)).map((w) => w.wallet_name)).toEqual(['내 현금', '체크/신용카드'])
  })

  it('빠진 기본값만 채운다', async () => {
    const repo = testRepo()
    await ensureBudgetDefaults(repo)
    const [cash] = await listWallets(repo)
    // 비정상적으로 기본 지갑이 지워진 경우 (규칙상 화면에서는 지울 수 없다)
    await repo.table('budget_wallets').softDelete(cash!.wallet_id)
    expect(await ensureBudgetDefaults(repo)).toEqual({ wallets: 1, categories: 0 })
  })
})
