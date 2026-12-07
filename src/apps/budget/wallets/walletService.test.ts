import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { ensureBudgetDefaults } from '../defaults'
import { BudgetRuleError } from '../shared/errors'
import { testRepo } from '../shared/testRepo'
import { walletDeleteBlocker } from './walletRules'
import { addWallet, deleteWallet, listWallets, moveWallet, renameWallet } from './walletService'

async function setup() {
  const repo = testRepo()
  await ensureBudgetDefaults(repo)
  return repo
}

describe('내 지갑', () => {
  it('지갑을 추가하면 맨 뒤에 붙고 기본 지갑이 아니다', async () => {
    const repo = await setup()
    const added = await addWallet(repo, { wallet_name: ' 트래블월렛 ', wallet_type: 'fx_card' })
    expect(added).toMatchObject({ wallet_name: '트래블월렛', wallet_type: 'fx_card', is_default: false })
    expect((await listWallets(repo)).map((w) => w.wallet_name)).toEqual(['현금', '체크/신용카드', '트래블월렛'])
  })

  it('이름·종류가 비어 있으면 추가하지 않는다', async () => {
    const repo = await setup()
    await expect(addWallet(repo, { wallet_name: '  ', wallet_type: 'cash' })).rejects.toThrow()
    await expect(addWallet(repo, { wallet_name: 'x', wallet_type: 'bank' as never })).rejects.toThrow()
    expect(await listWallets(repo)).toHaveLength(2)
  })

  it('기본 지갑은 삭제할 수 없다 (이름은 바꿀 수 있다)', async () => {
    const repo = await setup()
    const [cash, card] = await listWallets(repo)
    await expect(deleteWallet(repo, cash!.wallet_id)).rejects.toThrow(BudgetRuleError)
    await expect(deleteWallet(repo, card!.wallet_id)).rejects.toThrow('기본 지갑은 지울 수 없어요')
    const renamed = await renameWallet(repo, cash!, '지갑 현금')
    expect(renamed.wallet_name).toBe('지갑 현금')
    expect(await listWallets(repo)).toHaveLength(2)
  })

  it('추가한 지갑은 여행에 연결되지 않았을 때만 삭제된다', async () => {
    const repo = await setup()
    const a = await addWallet(repo, { wallet_name: '트래블월렛', wallet_type: 'fx_card' })
    const b = await addWallet(repo, { wallet_name: 'GLN', wallet_type: 'auto_exchange' })

    await expect(deleteWallet(repo, b.wallet_id, { isLinked: async () => true })).rejects.toThrow('여행에 연결된 지갑')
    await deleteWallet(repo, a.wallet_id) // 지금은 연결 확인이 항상 '연결 없음'
    expect((await listWallets(repo)).map((w) => w.wallet_name)).toEqual(['현금', '체크/신용카드', 'GLN'])
    // 소프트 삭제: 행은 남아 있다
    expect(await repo.table('budget_wallets').get(a.wallet_id, { includeDeleted: true })).toMatchObject({
      deleted_at: expect.any(String),
    })
  })

  it('순서를 위/아래로 바꾼다', async () => {
    const repo = await setup()
    const gln = await addWallet(repo, { wallet_name: 'GLN', wallet_type: 'auto_exchange' })
    await moveWallet(repo, gln.wallet_id, 'up')
    expect((await listWallets(repo)).map((w) => w.wallet_name)).toEqual(['현금', 'GLN', '체크/신용카드'])
    await moveWallet(repo, gln.wallet_id, 'up')
    await moveWallet(repo, gln.wallet_id, 'up') // 맨 위에서는 그대로
    expect((await listWallets(repo)).map((w) => w.wallet_name)).toEqual(['GLN', '현금', '체크/신용카드'])
    await moveWallet(repo, gln.wallet_id, 'down')
    expect((await listWallets(repo)).map((w) => w.wallet_name)).toEqual(['현금', 'GLN', '체크/신용카드'])
  })

  it('삭제 사유 규칙', () => {
    expect(walletDeleteBlocker({ is_default: true }, false)).toMatch('기본 지갑')
    expect(walletDeleteBlocker({ is_default: false }, true)).toMatch('여행에 연결된')
    expect(walletDeleteBlocker({ is_default: false }, false)).toBeNull()
  })
})
