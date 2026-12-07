import { ZERO, type Money } from '@/core/money'
import { balanceRate, walletBalance } from './balances'
import { type Context } from './context'
import { expenseBaseAmount } from './expenses'
import { applyRate } from './rate'

/** 총경비 (규칙 6) */
export interface TotalExpense {
  /** 실제값 + 계산값 */
  total: Money
  /** 사용자가 입력한 실제 원화 합 */
  actual: Money
  /** 평균환율로 계산한 원화 합 */
  computed: Money
  /** 계산값이 들어간 지출 건수 (화면: '계산값 N건 포함') */
  computed_count: number
  /** 원화를 표시할 수 없는 지출 건수 (화면: '원화 미표시 N건', 총경비에 넣지 않음) */
  unavailable_count: number
}

/** 남은 금액 (규칙 6) */
export interface RemainingAmount {
  /** 기준통화 합 (총경비에는 넣지 않는다) */
  total: Money
  /** 환율을 몰라 합계에 넣지 못한 통화 잔액 수 + 자동환전카드의 미반영 건수 */
  unavailable_count: number
}

/**
 * 규칙 6. 총경비 = 여행의 모든 지출 원화 합계(실제값 + 계산값).
 * 인출 수수료는 현금 원가에 녹아 있어 현금을 쓸 때 비용으로 잡히므로 따로 더하지 않는다.
 */
export function totalExpense(ctx: Context, filter?: (e: Context['expenses'][number]) => boolean): TotalExpense {
  let actual = ZERO
  let computed = ZERO
  let computedCount = 0
  let unavailable = 0
  for (const e of ctx.expenses) {
    if (filter && !filter(e)) continue
    const r = expenseBaseAmount(ctx, e)
    if (r.kind === 'actual') actual = actual.plus(r.base_amount!)
    else if (r.kind === 'computed') {
      computed = computed.plus(r.base_amount!)
      computedCount++
    } else unavailable++
  }
  return { total: actual.plus(computed), actual, computed, computed_count: computedCount, unavailable_count: unavailable }
}

/**
 * 규칙 6. 남은 금액 = Σ 현금·외화충전카드 잔액 × R(지갑, 통화) + Σ 자동환전카드 원화 잔액.
 * 이 지갑에 그 통화 취득 기록이 없으면 R(통화)를 쓰고, 그것도 없으면 합계에서 빼고 건수만 센다.
 */
export function remainingAmount(ctx: Context): RemainingAmount {
  let total = ZERO
  let unavailable = 0
  for (const trip_wallet_id of ctx.walletTypes.keys()) {
    const b = walletBalance(ctx, trip_wallet_id)
    if (b.wallet_type === 'auto_exchange') {
      total = total.plus(b.base_amount)
      unavailable += b.unreflected_count
    } else if (b.wallet_type !== 'card') {
      for (const c of b.currencies) {
        if (c.amount.isZero()) continue
        const rate = balanceRate(ctx, trip_wallet_id, c.currency)
        if (rate) total = total.plus(applyRate(rate, c.amount))
        else unavailable++
      }
    }
  }
  return { total, unavailable_count: unavailable }
}
