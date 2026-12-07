import type { UserCreatedHook } from '@/core/auth'
import type { Repository } from '@/core/data'
import { categoriesTable } from './categories/categoryService'
import type { CategoryIconName } from './categories/icons'
import type { WalletType } from './wallets/types'
import { walletsTable } from './wallets/walletService'

/** 기본 지갑 2개 (삭제 불가, 이름만 변경 가능) */
export const DEFAULT_WALLETS: readonly { wallet_type: WalletType; wallet_name: string }[] = [
  { wallet_type: 'cash', wallet_name: '현금' },
  { wallet_type: 'card', wallet_name: '체크/신용카드' },
]

/** 기본 대그룹 8개 (수정·삭제 불가) */
export const DEFAULT_CATEGORY_GROUPS: readonly { category_name: string; icon: CategoryIconName }[] = [
  { category_name: '숙소', icon: 'hotel' },
  { category_name: '식비', icon: 'food' },
  { category_name: '이동수단', icon: 'transport' },
  { category_name: '입장료', icon: 'ticket' },
  { category_name: '액티비티', icon: 'activity' },
  { category_name: '쇼핑', icon: 'shopping' },
  { category_name: '기타', icon: 'etc' },
  { category_name: '여행준비', icon: 'prep' },
]

/**
 * 가계부 기본값 만들기. 이미 있는 것은 만들지 않는다(여러 번 불려도 안전).
 * - 지갑: 기본 지갑 중 같은 종류(wallet_type)가 있으면 있는 것으로 본다 (이름은 사용자가 바꿀 수 있으므로)
 * - 카테고리: 기본 대그룹 중 같은 이름이 있으면 있는 것으로 본다 (기본 카테고리는 이름을 바꿀 수 없으므로)
 */
export async function ensureBudgetDefaults(repo: Repository): Promise<{ wallets: number; categories: number }> {
  const wallets = walletsTable(repo)
  const existingWallets = await wallets.list()
  let walletCount = 0
  for (const [i, w] of DEFAULT_WALLETS.entries()) {
    if (existingWallets.some((e) => e.is_default && e.wallet_type === w.wallet_type)) continue
    await wallets.create({ ...w, is_default: true, sort_order: i })
    walletCount++
  }

  const categories = categoriesTable(repo)
  const existingCategories = await categories.list()
  let categoryCount = 0
  for (const [i, c] of DEFAULT_CATEGORY_GROUPS.entries()) {
    if (existingCategories.some((e) => e.is_default && e.parent_category_id === null && e.category_name === c.category_name)) {
      continue
    }
    await categories.create({ ...c, parent_category_id: null, is_default: true, sort_order: i })
    categoryCount++
  }
  return { wallets: walletCount, categories: categoryCount }
}

/** 가입 직후 shell 이 부른다 (AppModule.onUserCreated) */
export const createBudgetDefaults: UserCreatedHook = async ({ repo }) => {
  await ensureBudgetDefaults(repo)
}
