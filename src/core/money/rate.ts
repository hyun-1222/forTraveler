import { rateUnitOf } from '@/core/i18n-geo'
import { money, safeDivide, type Money, type MoneyInput } from './decimal'
import { formatMoney, formatNumber } from './format'

/**
 * 환율은 항상 "외화 1단위당 기준통화"다. (1 USD = 1,400원)
 * 계산은 1단위 기준, 표시만 JPY 등은 100단위로 한다.
 */

/** 환율 = 기준통화 금액 ÷ 외화 금액. 외화가 0이면 null */
export function computeRate(baseAmount: MoneyInput, amount: MoneyInput): Money | null {
  return safeDivide(baseAmount, amount)
}

/** 외화 금액 × 환율 = 기준통화 금액 (반올림하지 않음) */
export function convertToBase(amount: MoneyInput, rate: MoneyInput): Money {
  return money(amount).times(rate)
}

/** 환율 표시 소수 자릿수: 보통 최대 2자리, 1보다 작으면 유효숫자 4자리 (0.0007 → '0.0007') */
function rateFractionDigits(value: Money): number {
  const abs = value.abs()
  if (abs.isZero() || abs.gte(1)) return 2
  return Math.max(2, -abs.e + 3)
}

/** 환율 숫자만: 표시 단위 반영. (11.0, 'JPY' → '1,100') */
export function formatRateValue(rate: MoneyInput, currency: string): string {
  const value = money(rate).times(rateUnitOf(currency))
  return formatNumber(value, { maxFractionDigits: rateFractionDigits(value) })
}

/** 환율 표기. (1400, 'USD', 'KRW') → '1 USD = 1,400원', (11, 'JPY', 'KRW') → '100 JPY = 1,100원' */
export function formatRate(rate: MoneyInput, currency: string, baseCurrency: string): string {
  const unit = rateUnitOf(currency)
  const value = money(rate).times(unit)
  return `${unit} ${currency} = ${formatMoney(value, baseCurrency, { maxFractionDigits: rateFractionDigits(value) })}`
}
