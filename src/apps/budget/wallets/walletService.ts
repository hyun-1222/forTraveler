import type { Repository } from '@/core/data'
import { BudgetRuleError } from '../shared/errors'
import { byOrder, moveOrderChanges, nextSortOrder } from '../shared/order'
import type { Wallet } from './types'
import { isWalletLinkedToTrip, type WalletLinkCheck } from './usage'
import { addWalletSchema, renameWalletSchema, walletDeleteBlocker, type AddWalletInput } from './walletRules'

/** 내 지갑 쓰기·읽기. 화면 → 훅 → 이 함수 → Repository */

export function walletsTable(repo: Repository) {
  return repo.table<'budget_wallets', Wallet>('budget_wallets')
}

/** 삭제되지 않은 지갑, 표시 순서대로 */
export async function listWallets(repo: Repository): Promise<Wallet[]> {
  return (await walletsTable(repo).list()).sort(byOrder)
}

/** 지갑 추가 (사용자가 추가한 지갑은 is_default=false, 맨 뒤) */
export async function addWallet(repo: Repository, input: AddWalletInput): Promise<Wallet> {
  const values = addWalletSchema.parse(input)
  const table = walletsTable(repo)
  const existing = await table.list()
  return table.create({ ...values, is_default: false, sort_order: nextSortOrder(existing) })
}

/** 이름 바꾸기 (기본 지갑도 가능). 지갑 종류는 바꾸지 않는다 */
export async function renameWallet(repo: Repository, wallet: Pick<Wallet, 'wallet_id' | 'version'>, wallet_name: string) {
  const values = renameWalletSchema.parse({ wallet_name })
  return walletsTable(repo).update(wallet.wallet_id, values, { expectedVersion: wallet.version })
}

/** 한 칸 위/아래로. 바뀐 행마다 update 1회 */
export async function moveWallet(repo: Repository, wallet_id: string, direction: 'up' | 'down'): Promise<void> {
  const table = walletsTable(repo)
  const changes = moveOrderChanges(await table.list(), (w) => w.wallet_id, wallet_id, direction)
  for (const c of changes) await table.update(c.id, { sort_order: c.sort_order })
}

/** 삭제 (소프트). 기본 지갑, 여행에 연결된 지갑은 BudgetRuleError */
export async function deleteWallet(
  repo: Repository,
  wallet_id: string,
  options: { isLinked?: WalletLinkCheck } = {},
): Promise<void> {
  const table = walletsTable(repo)
  const wallet = await table.get(wallet_id)
  if (!wallet) throw new BudgetRuleError('이미 지워졌거나 찾을 수 없는 지갑이에요.')
  const linked = wallet.is_default ? false : await (options.isLinked ?? isWalletLinkedToTrip)(repo, wallet_id)
  const blocker = walletDeleteBlocker(wallet, linked)
  if (blocker) throw new BudgetRuleError(blocker)
  await table.softDelete(wallet_id)
}
