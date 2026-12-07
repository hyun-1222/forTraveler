import { money, type Money } from '@/core/money'
import { currencyRate, walletCurrencyRate } from './cost'
import { cached, walletTypeOf, type Context, type Expense } from './context'
import { applyRate, makeRate } from './rate'
import type { Rate, ValueKind } from './types'

/** 지출의 기준통화 금액 */
export interface ExpenseBase {
  /** actual: 사용자가 입력한 실제값 / computed: 평균환율로 계산 / unavailable: 원화 표시 불가 */
  kind: ValueKind
  /** 기준통화 금액 (반올림하지 않음). unavailable 이면 null */
  base_amount: Money | null
  /** 적용 환율: 실제값이면 원화 ÷ 외화, 계산값이면 쓴 평균환율. 없으면 null */
  rate: Rate | null
}

/**
 * 규칙 3. 지출의 원화 금액
 * | 지갑              | 실제 원화 있음                 | 없음                      |
 * | 체크/신용카드      | 실제 원화, 환율 = 원화 ÷ 외화  | 외화 × R(통화)            |
 * | 자동환전카드       | 실제 원화, 환율 = 원화 ÷ 외화  | 외화 × R(통화)            |
 * | 외화충전카드       | (해당 없음)                    | 외화 × R(이 카드, 통화)    |
 * | 현금              | (해당 없음)                    | 외화 × R(현금, 통화)       |
 * - 충전 기록이 없는 지갑의 지출은 R(통화)로 계산한다.
 * - 그 통화의 취득 기록이 여행 전체에 없으면 unavailable (참고환율은 관리하지 않음).
 * - 기준통화로 쓴 지출은 금액 그대로 실제값(환율 1). [PRD에 없는 해석]
 */
export function expenseBaseAmount(ctx: Context, e: Expense): ExpenseBase {
  return cached(ctx, `E:${e.expense_id}`, (): ExpenseBase => {
    if (e.currency === ctx.base_currency) {
      return { kind: 'actual', base_amount: e.amount, rate: makeRate(e.amount, e.amount) }
    }
    const type = walletTypeOf(ctx, e.trip_wallet_id)
    if ((type === 'card' || type === 'auto_exchange') && e.base_amount) {
      return { kind: 'actual', base_amount: e.base_amount, rate: makeRate(e.base_amount, e.amount) }
    }
    const rate =
      type === 'cash' || type === 'fx_card'
        ? (walletCurrencyRate(ctx, e.trip_wallet_id, e.currency) ?? currencyRate(ctx, e.currency))
        : currencyRate(ctx, e.currency)
    if (!rate) return { kind: 'unavailable', base_amount: null, rate: null }
    return { kind: 'computed', base_amount: applyRate(rate, e.amount), rate }
  })
}

/** 기준통화 금액 (없으면 null) — 합계용 */
export function expenseBaseValue(ctx: Context, e: Expense): Money | null {
  const r = expenseBaseAmount(ctx, e)
  return r.base_amount ? money(r.base_amount) : null
}
