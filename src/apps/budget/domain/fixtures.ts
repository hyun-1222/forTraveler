import type { ExpenseInput, TopupInput, TripBudgetInput, WithdrawalInput } from './types'

/**
 * PRD '데이터 모델' > '예시 데이터: 도쿄 여행 한 건' 그대로 (테스트용).
 * ID 는 PRD 표처럼 줄여 쓴다. 일시는 표의 현지 시각을 UTC 로 바꾼 값.
 */
export const TW = { cash: 'TW1', card: 'TW2', travelWallet: 'TW3', gln: 'TW4' } as const

const topup = (t: Partial<TopupInput> & Pick<TopupInput, 'topup_id' | 'trip_wallet_id' | 'base_amount'>): TopupInput => ({
  occurred_at: '2026-12-18T01:00:00Z',
  currency: null,
  amount: null,
  ...t,
})

const expense = (e: Partial<ExpenseInput> & Pick<ExpenseInput, 'expense_id' | 'trip_wallet_id' | 'amount'>): ExpenseInput => ({
  category_id: 'C7',
  occurred_at: '2026-12-20T06:00:00Z',
  time_zone: 'Asia/Tokyo',
  currency: 'JPY',
  base_amount: null,
  ...e,
})

export const TOKYO_TOPUPS: TopupInput[] = [
  topup({ topup_id: 'P1', trip_wallet_id: TW.travelWallet, occurred_at: '2026-12-18T01:00:00Z', currency: 'JPY', amount: '10000', base_amount: '100000' }),
  topup({ topup_id: 'P2', trip_wallet_id: TW.travelWallet, occurred_at: '2026-12-19T00:00:00Z', currency: 'JPY', amount: '10000', base_amount: '120000' }),
  topup({ topup_id: 'P3', trip_wallet_id: TW.cash, occurred_at: '2026-12-19T06:00:00Z', currency: 'JPY', amount: '10000', base_amount: '90000' }),
  topup({ topup_id: 'P4', trip_wallet_id: TW.gln, occurred_at: '2026-12-19T07:00:00Z', base_amount: '100000' }),
]

export const TOKYO_WITHDRAWALS: WithdrawalInput[] = [
  {
    withdrawal_id: 'D1',
    from_trip_wallet_id: TW.travelWallet,
    to_trip_wallet_id: TW.cash,
    occurred_at: '2026-12-20T02:00:00Z',
    currency: 'JPY',
    amount: '10000',
    fee_currency: 'JPY',
    fee_amount: '1000',
    exchange_rate: null,
    base_amount: null,
  },
]

export const TOKYO_EXPENSES: ExpenseInput[] = [
  expense({ expense_id: 'E1', trip_wallet_id: TW.card, category_id: 'C1', occurred_at: '2026-12-20T06:00:00Z', amount: '30000', base_amount: '285000' }),
  expense({ expense_id: 'E2', trip_wallet_id: TW.gln, category_id: 'C21', occurred_at: '2026-12-20T10:30:00Z', amount: '1200' }),
  expense({ expense_id: 'E3', trip_wallet_id: TW.cash, category_id: 'C2', occurred_at: '2026-12-21T03:00:00Z', amount: '5000' }),
  expense({ expense_id: 'E4', trip_wallet_id: TW.travelWallet, category_id: 'C6', occurred_at: '2026-12-22T07:00:00Z', amount: '3000' }),
]

export const TOKYO: TripBudgetInput = {
  base_currency: 'KRW',
  wallets: [
    { trip_wallet_id: TW.cash, wallet_type: 'cash' },
    { trip_wallet_id: TW.card, wallet_type: 'card' },
    { trip_wallet_id: TW.travelWallet, wallet_type: 'fx_card' },
    { trip_wallet_id: TW.gln, wallet_type: 'auto_exchange' },
  ],
  topups: TOKYO_TOPUPS,
  withdrawals: TOKYO_WITHDRAWALS,
  expenses: TOKYO_EXPENSES,
}

/** 카테고리 (일부): C21 라멘은 C2 식비의 소그룹 */
export const TOKYO_CATEGORIES = [
  { category_id: 'C1', parent_category_id: null },
  { category_id: 'C2', parent_category_id: null },
  { category_id: 'C6', parent_category_id: null },
  { category_id: 'C21', parent_category_id: 'C2' },
]
