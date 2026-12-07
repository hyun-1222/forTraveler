import { money, ZERO, type Money } from '@/core/money'
import type { TripBudgetInput, WalletType } from './types'

/**
 * 계산용으로 정리한 여행 데이터. 금액은 모두 Decimal 로 바꾸고, 계산 결과는 캐시에 둔다.
 * 입력 배열의 순서는 결과에 영향을 주지 않는다(합계만 쓰고 시간순 누적을 하지 않음).
 */

export interface Topup {
  topup_id: string
  trip_wallet_id: string
  occurred_at: string
  currency: string | null
  amount: Money | null
  base_amount: Money
}

export interface Withdrawal {
  withdrawal_id: string
  from_trip_wallet_id: string
  to_trip_wallet_id: string
  occurred_at: string
  currency: string
  amount: Money
  /** 인출 통화로 낸 수수료 (카드 잔액에서 함께 빠진다) */
  local_fee: Money
  /** 기준통화로 낸 수수료 */
  base_fee: Money
  /** 수수료 통화가 기준통화도 인출 통화도 아니면 true (원가 계산 불가) */
  fee_unknown: boolean
  exchange_rate: Money | null
  base_amount: Money | null
}

export interface Expense {
  expense_id: string
  trip_wallet_id: string
  category_id: string
  occurred_at: string
  time_zone: string
  currency: string
  amount: Money
  base_amount: Money | null
}

export interface Context {
  base_currency: string
  walletTypes: ReadonlyMap<string, WalletType>
  topups: readonly Topup[]
  withdrawals: readonly Withdrawal[]
  expenses: readonly Expense[]
  /** 계산 결과 캐시 (같은 입력이면 같은 결과이므로 한 번만 계산) */
  cache: Map<string, unknown>
}

const opt = (v: Parameters<typeof money>[0] | null | undefined) => (v === null || v === undefined || v === '' ? null : money(v))

export function createContext(input: TripBudgetInput): Context {
  return {
    base_currency: input.base_currency,
    walletTypes: new Map(input.wallets.map((w) => [w.trip_wallet_id, w.wallet_type])),
    topups: input.topups.map((t) => ({
      topup_id: t.topup_id,
      trip_wallet_id: t.trip_wallet_id,
      occurred_at: t.occurred_at,
      currency: t.currency,
      amount: opt(t.amount),
      base_amount: money(t.base_amount),
    })),
    withdrawals: input.withdrawals.map((w) => {
      const fee = opt(w.fee_amount)
      const feeCurrency = w.fee_currency ?? w.currency
      const isLocal = feeCurrency === w.currency
      const isBase = !isLocal && feeCurrency === input.base_currency
      return {
        withdrawal_id: w.withdrawal_id,
        from_trip_wallet_id: w.from_trip_wallet_id,
        to_trip_wallet_id: w.to_trip_wallet_id,
        occurred_at: w.occurred_at,
        currency: w.currency,
        amount: money(w.amount),
        local_fee: fee && isLocal ? fee : ZERO,
        base_fee: fee && isBase ? fee : ZERO,
        fee_unknown: !!fee && !fee.isZero() && !isLocal && !isBase,
        exchange_rate: opt(w.exchange_rate),
        base_amount: opt(w.base_amount),
      }
    }),
    expenses: input.expenses.map((e) => ({
      expense_id: e.expense_id,
      trip_wallet_id: e.trip_wallet_id,
      category_id: e.category_id,
      occurred_at: e.occurred_at,
      time_zone: e.time_zone,
      currency: e.currency,
      amount: money(e.amount),
      base_amount: opt(e.base_amount),
    })),
    cache: new Map(),
  }
}

/** 캐시에 있으면 꺼내고, 없으면 계산해서 넣는다 */
export function cached<T>(ctx: Context, key: string, compute: () => T): T {
  if (ctx.cache.has(key)) return ctx.cache.get(key) as T
  const value = compute()
  ctx.cache.set(key, value)
  return value
}

export function walletTypeOf(ctx: Context, trip_wallet_id: string): WalletType | undefined {
  return ctx.walletTypes.get(trip_wallet_id)
}

/** 통화별 잔액을 가지는 지갑 (현금, 외화충전카드) */
export function holdsForeignCurrency(type: WalletType | undefined): boolean {
  return type === 'cash' || type === 'fx_card'
}
