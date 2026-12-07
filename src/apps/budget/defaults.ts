import type { UserCreatedHook } from '@/core/auth'

/**
 * 가입 직후 가계부 기본값 만들기.
 * 3단계에서 채운다: 기본 지갑 2개(현금 cash, 체크/신용카드 card) + 기본 대그룹 카테고리 8개.
 * 여러 번 불려도 이미 있으면 만들지 않게(멱등) 구현할 것.
 */
export const createBudgetDefaults: UserCreatedHook = async () => {
  // 3단계에서 구현
}
