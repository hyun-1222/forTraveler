/**
 * 평균환율·원가·잔액 계산 (순수 함수, PRD '환율·원가 계산 규칙' 규칙 1~6).
 * DB·화면과 무관하게 입력값만 받아 계산하며, 계산 결과는 저장하지 않는다.
 * 화면은 createTripCalculator(여행 데이터) 하나로 모든 계산값을 얻는다.
 */
export type { CurrencyBalance, WalletBalance } from './balances'
export { createTripCalculator, type TripCalculator } from './calculator'
export type { WithdrawalCost } from './cost'
export type { ExpenseBase } from './expenses'
export { applyRate, makeRate, rateValue } from './rate'
export { localDateOf, type ExchangeSummary } from './report'
export type { RemainingAmount, TotalExpense } from './totals'
export type {
  ExpenseInput,
  ExpenseRow,
  Rate,
  TopupInput,
  TopupRow,
  TripBudgetInput,
  TripWalletInput,
  TripWalletRow,
  ValueKind,
  WithdrawalInput,
  WithdrawalRow,
} from './types'
