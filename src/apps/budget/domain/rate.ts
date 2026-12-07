import { money, ZERO, type Money, type MoneyInput } from '@/core/money'
import type { Rate } from './types'

/** 평균환율 만들기: Σ원가 ÷ Σ외화. 외화 합이 0이면 null (취득 기록 없음) */
export function makeRate(base_amount: MoneyInput, amount: MoneyInput): Rate | null {
  const a = money(amount)
  return a.isZero() ? null : { base_amount: money(base_amount), amount: a }
}

/** 환율 숫자 (외화 1단위당 기준통화). 표시용이며 반올림하지 않는다 */
export function rateValue(rate: Rate): Money {
  return rate.base_amount.div(rate.amount)
}

/** 외화 × 평균환율 = 기준통화 금액. 곱한 뒤 나눠서 오차를 줄인다 */
export function applyRate(rate: Rate, amount: MoneyInput): Money {
  return money(amount).times(rate.base_amount).div(rate.amount)
}

/** 원가·외화 묶음을 더해 평균환율로 */
export function averageRate(parts: readonly { base_amount: Money; amount: Money }[]): Rate | null {
  let base = ZERO
  let amount = ZERO
  for (const p of parts) {
    base = base.plus(p.base_amount)
    amount = amount.plus(p.amount)
  }
  return makeRate(base, amount)
}
