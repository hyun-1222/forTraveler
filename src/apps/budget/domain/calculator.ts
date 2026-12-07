import { balanceRate, walletBalance, type WalletBalance } from './balances'
import { createContext, type Context } from './context'
import { currencyRate, walletCurrencyRate, withdrawalCost, type WithdrawalCost } from './cost'
import { expenseBaseAmount, type ExpenseBase } from './expenses'
import { exchangeSummary, rollUpToGroups, totalsByCategory, totalsByLocalDate, type ExchangeSummary } from './report'
import { remainingAmount, totalExpense, type RemainingAmount, type TotalExpense } from './totals'
import type { Rate, TripBudgetInput } from './types'

/**
 * 여행 하나의 지갑 계산기. 입력값만 받아 계산하고 아무것도 저장하지 않는다.
 * 같은 입력이면 언제나 같은 결과 (입력 배열의 순서와 무관). 결과는 반올림하지 않는다(표시 단계에서).
 */
export interface TripCalculator {
  readonly base_currency: string
  /** 규칙 1. R(지갑, 통화) — 현금·외화충전카드. 없으면 null */
  walletCurrencyRate(trip_wallet_id: string, currency: string): Rate | null
  /** 규칙 2. R(통화). 취득 기록이 없으면 null */
  currencyRate(currency: string): Rate | null
  /** 규칙 4. 인출 원가 */
  withdrawalCost(withdrawal_id: string): WithdrawalCost
  /** 규칙 3. 지출의 기준통화 금액 (실제값/계산값/표시 불가) */
  expenseBaseAmount(expense_id: string): ExpenseBase
  /** 규칙 5. 지갑 잔액 */
  walletBalance(trip_wallet_id: string): WalletBalance
  /** 규칙 5. 이 여행의 모든 지갑 잔액 (입력 지갑 순서) */
  balances(): WalletBalance[]
  /** 규칙 6. 잔액을 기준통화로 바꿀 때 쓰는 환율 */
  balanceRate(trip_wallet_id: string, currency: string): Rate | null
  /** 규칙 6. 총경비 */
  totalExpense(): TotalExpense
  /** 규칙 6. 남은 금액 */
  remainingAmount(): RemainingAmount
  /** 리포트: 카테고리별 합계 (categories 를 주면 소그룹을 대그룹으로 묶는다) */
  totalsByCategory(categories?: readonly { category_id: string; parent_category_id: string | null }[]): Map<string, TotalExpense>
  /** 리포트: 현지 날짜별 합계 */
  totalsByLocalDate(): { date: string; totals: TotalExpense }[]
  /** 리포트: 환전 요약 */
  exchangeSummary(): ExchangeSummary[]
}

export function createTripCalculator(input: TripBudgetInput): TripCalculator {
  const ctx: Context = createContext(input)
  const withdrawal = (id: string) => {
    const w = ctx.withdrawals.find((x) => x.withdrawal_id === id)
    if (!w) throw new Error(`인출 ${id} 이(가) 입력에 없습니다.`)
    return w
  }
  const expense = (id: string) => {
    const e = ctx.expenses.find((x) => x.expense_id === id)
    if (!e) throw new Error(`지출 ${id} 이(가) 입력에 없습니다.`)
    return e
  }
  return {
    base_currency: ctx.base_currency,
    walletCurrencyRate: (id, currency) => walletCurrencyRate(ctx, id, currency),
    currencyRate: (currency) => currencyRate(ctx, currency),
    withdrawalCost: (id) => withdrawalCost(ctx, withdrawal(id)),
    expenseBaseAmount: (id) => expenseBaseAmount(ctx, expense(id)),
    walletBalance: (id) => walletBalance(ctx, id),
    balances: () => [...ctx.walletTypes.keys()].map((id) => walletBalance(ctx, id)),
    balanceRate: (id, currency) => balanceRate(ctx, id, currency),
    totalExpense: () => totalExpense(ctx),
    remainingAmount: () => remainingAmount(ctx),
    totalsByCategory: (categories) => {
      const totals = totalsByCategory(ctx)
      return categories ? rollUpToGroups(totals, categories) : totals
    },
    totalsByLocalDate: () => totalsByLocalDate(ctx),
    exchangeSummary: () => exchangeSummary(ctx),
  }
}

