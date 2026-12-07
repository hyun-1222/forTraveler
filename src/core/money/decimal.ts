import Decimal from 'decimal.js'

/**
 * 금액 연산은 모두 이 파일의 Decimal 로 한다. number(부동소수점)로 금액을 계산하지 않는다.
 * DB 의 numeric 값은 문자열로 주고받는다.
 */
export const Money = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP })
export type Money = Decimal

/** 금액 입력으로 받을 수 있는 값. number 는 받지 않는다(부동소수점 오차 방지). */
export type MoneyInput = string | Decimal

export function money(value: MoneyInput): Money {
  return new Money(value)
}

export const ZERO: Money = new Money(0)

export function sum(values: readonly MoneyInput[]): Money {
  return values.reduce<Money>((acc, v) => acc.plus(v), ZERO)
}

/** 나눗셈. 분모가 0이면 null (예: 취득 외화 합계가 0인 평균환율). */
export function safeDivide(numerator: MoneyInput, denominator: MoneyInput): Money | null {
  const d = money(denominator)
  if (d.isZero()) return null
  return money(numerator).div(d)
}

/** DB(numeric)·JSON 에 저장할 문자열. 지수 표기 없이 그대로. */
export function toStorage(value: Money): string {
  return value.toFixed()
}

/**
 * 사용자가 입력한 금액 문자열을 해석한다. 쉼표·공백은 무시.
 * 숫자가 아니면 null. ('1,234.5' → 1234.5)
 */
export function parseAmount(text: string): Money | null {
  const cleaned = text.replace(/[,\s]/g, '')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null
  return money(cleaned)
}
