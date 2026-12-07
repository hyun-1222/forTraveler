import type { Repository } from '@/core/data'

/**
 * 카테고리를 쓴 지출이 있는지 (budget_expenses 에 행이 있는지).
 * 지출 테이블은 6단계에서 만든다. 그때 이 함수를 실제로 구현한다. 지금은 항상 '지출 없음'.
 */
export type CategoryExpenseCheck = (repo: Repository, category_id: string) => Promise<boolean>

export const categoryHasExpenses: CategoryExpenseCheck = async () => false
