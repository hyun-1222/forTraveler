import type { Repository } from '@/core/data'

/**
 * 지갑이 어느 여행에 연결됐는지 (budget_trip_wallets 에 행이 있는지).
 * 여행 지갑 테이블은 5단계에서 만든다. 그때 이 함수를 실제로 구현한다. 지금은 항상 '연결 없음'.
 */
export type WalletLinkCheck = (repo: Repository, wallet_id: string) => Promise<boolean>

export const isWalletLinkedToTrip: WalletLinkCheck = async () => false
