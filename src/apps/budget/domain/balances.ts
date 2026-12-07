import { ZERO, type Money } from '@/core/money'
import { currencyRate, walletCurrencyRate, withdrawalCost } from './cost'
import { cached, walletTypeOf, type Context } from './context'
import { expenseBaseAmount } from './expenses'
import { makeRate } from './rate'
import type { Rate, WalletType } from './types'

/** 현금·외화충전카드의 통화 하나의 잔액 */
export interface CurrencyBalance {
  currency: string
  /** 잔액 (외화, 마이너스 가능) */
  amount: Money
  /** 이 지갑의 평균환율 R(지갑, 통화). 이 지갑에 취득 기록이 없으면 null */
  rate: Rate | null
}

export type WalletBalance =
  | { trip_wallet_id: string; wallet_type: 'cash' | 'fx_card'; currencies: CurrencyBalance[] }
  | {
      trip_wallet_id: string
      wallet_type: 'auto_exchange'
      /** 기준통화 잔액 (마이너스 가능) */
      base_amount: Money
      /** 원화를 계산할 수 없어 잔액에서 빼지 못한 지출·인출 건수 */
      unreflected_count: number
    }
  | { trip_wallet_id: string; wallet_type: 'card' }

/**
 * 규칙 5. 지갑 잔액 (마이너스 허용)
 * - 현금·외화충전카드: 통화별 유입(충전·환전 + 들어온 인출) − 지출 − 나간 인출(출금액 + 현지통화 수수료)
 * - 자동환전카드: 원화 충전 합계 − 지출 원화(실제, 없으면 계산값) − 인출 원가(원화)
 * - 체크/신용카드: 잔액 없음
 * 잔액이 0인 통화도 거래가 있었으면 목록에 남긴다.
 */
export function walletBalance(ctx: Context, trip_wallet_id: string): WalletBalance {
  return cached(ctx, `B:${trip_wallet_id}`, (): WalletBalance => {
    const type = walletTypeOf(ctx, trip_wallet_id) as WalletType
    if (type === 'card') return { trip_wallet_id, wallet_type: 'card' }

    if (type === 'auto_exchange') {
      let base = ZERO
      let unreflected = 0
      for (const t of ctx.topups) if (t.trip_wallet_id === trip_wallet_id) base = base.plus(t.base_amount)
      for (const e of ctx.expenses) {
        if (e.trip_wallet_id !== trip_wallet_id) continue
        const r = expenseBaseAmount(ctx, e)
        if (r.base_amount) base = base.minus(r.base_amount)
        else unreflected++
      }
      for (const w of ctx.withdrawals) {
        if (w.from_trip_wallet_id !== trip_wallet_id) continue
        const c = withdrawalCost(ctx, w)
        if (c.base_amount) base = base.minus(c.base_amount)
        else unreflected++
      }
      return { trip_wallet_id, wallet_type: 'auto_exchange', base_amount: base, unreflected_count: unreflected }
    }

    const byCurrency = new Map<string, Money>()
    const add = (currency: string, delta: Money) => byCurrency.set(currency, (byCurrency.get(currency) ?? ZERO).plus(delta))
    for (const t of ctx.topups) {
      if (t.trip_wallet_id === trip_wallet_id && t.currency && t.amount) add(t.currency, t.amount)
    }
    for (const w of ctx.withdrawals) {
      if (w.to_trip_wallet_id === trip_wallet_id) add(w.currency, w.amount)
      if (w.from_trip_wallet_id === trip_wallet_id) add(w.currency, w.amount.plus(w.local_fee).negated())
    }
    for (const e of ctx.expenses) if (e.trip_wallet_id === trip_wallet_id) add(e.currency, e.amount.negated())

    const currencies = [...byCurrency.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([currency, amount]) => ({ currency, amount, rate: walletCurrencyRate(ctx, trip_wallet_id, currency) }))
    return { trip_wallet_id, wallet_type: type, currencies }
  })
}

/**
 * 잔액을 기준통화로 바꿀 때 쓰는 환율 (규칙 6 '남은 금액'):
 * R(지갑, 통화) → 없으면 R(통화) → 기준통화면 1 → 그래도 없으면 null.  [R(통화) 대체는 PRD에 없는 해석]
 */
export function balanceRate(ctx: Context, trip_wallet_id: string, currency: string): Rate | null {
  if (currency === ctx.base_currency) return makeRate('1', '1')
  return walletCurrencyRate(ctx, trip_wallet_id, currency) ?? currencyRate(ctx, currency)
}
