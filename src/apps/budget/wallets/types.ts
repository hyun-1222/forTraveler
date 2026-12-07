import type { CommonColumns } from '@/core/data'

/** 지갑 종류 (PRD '설정 > 내 지갑') */
export type WalletType = 'cash' | 'card' | 'auto_exchange' | 'fx_card'

export const WALLET_TYPES: readonly {
  value: WalletType
  label: string
  example: string
  balance: string
  /** 지갑 추가 때 이름 칸에 보여줄 예시 */
  nameExample: string
}[] = [
  { value: 'cash', label: '현금', example: '지갑 속 현금', balance: '통화별 잔액', nameExample: '비상금 현금' },
  { value: 'card', label: '체크/신용카드', example: '국민 체크카드', balance: '잔액 없음 (결제 후 원화 확정)', nameExample: '국민 체크카드' },
  { value: 'auto_exchange', label: '자동환전카드', example: 'GLN, 알리페이', balance: '기준통화 잔액', nameExample: 'GLN' },
  { value: 'fx_card', label: '외화충전카드', example: '트래블월렛', balance: '통화별 잔액', nameExample: '트래블월렛' },
]

export function walletTypeLabel(type: WalletType): string {
  return WALLET_TYPES.find((t) => t.value === type)?.label ?? type
}

/** budget_wallets 행 (PRD '데이터 모델' > budget_wallets) */
export interface Wallet extends CommonColumns {
  wallet_id: string
  wallet_name: string
  wallet_type: WalletType
  is_default: boolean
  sort_order: number
}
