import { minorUnitsOf } from '@/core/i18n-geo'
import { money, type Money, type MoneyInput } from './decimal'

const LOCALE = 'ko-KR'

/**
 * 한국어 화면에서 기호 대신 단위를 뒤에 붙이는 통화. (계산과 무관한 표기 규칙)
 * 기준통화가 무엇이든 이 표만 보고 표기하므로 KRW 하드코딩이 아니다.
 */
const SUFFIX_UNITS: Readonly<Record<string, string>> = {
  KRW: '원',
}

/** 통화 자릿수에 맞춰 반올림 (ROUND_HALF_UP) */
export function roundToCurrency(value: MoneyInput, currency: string): Money {
  return money(value).toDecimalPlaces(minorUnitsOf(currency))
}

export interface NumberFormatOptions {
  /** 소수 자릿수 고정 */
  fractionDigits?: number
  /** 최대 소수 자릿수 (끝의 0은 지운다). fractionDigits 와 함께 쓰지 않는다 */
  maxFractionDigits?: number
}

/** 천 단위 쉼표를 넣은 숫자 문자열 (Decimal 그대로, 부동소수점 변환 없음) */
export function formatNumber(value: MoneyInput, options: NumberFormatOptions = {}): string {
  const d = money(value)
  let fixed: string
  if (options.fractionDigits !== undefined) {
    fixed = d.toFixed(options.fractionDigits)
  } else if (options.maxFractionDigits !== undefined) {
    fixed = d.toDecimalPlaces(options.maxFractionDigits).toFixed()
  } else {
    fixed = d.toFixed()
  }
  const negative = fixed.startsWith('-')
  const [intPart = '0', fracPart] = (negative ? fixed.slice(1) : fixed).split('.')
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const body = fracPart ? `${grouped}.${fracPart}` : grouped
  // -0 은 0 으로
  return negative && /[1-9]/.test(body) ? `-${body}` : body
}

/** 통화 자릿수로 반올림한 숫자 문자열. '1234.5', 'JPY' → '1,235' */
export function formatAmount(value: MoneyInput, currency: string): string {
  return formatNumber(roundToCurrency(value, currency), { fractionDigits: minorUnitsOf(currency) })
}

const affixCache = new Map<string, { prefix: string; suffix: string }>()

/** Intl 로 통화 기호 위치만 알아낸다 ('$', '¥', 'US$' 등). 모르는 통화면 코드 뒤에 붙임 */
function currencyAffix(currency: string): { prefix: string; suffix: string } {
  const cached = affixCache.get(currency)
  if (cached) return cached
  let result = { prefix: '', suffix: ` ${currency}` }
  try {
    const parts = new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(1)
    const numberIndex = parts.findIndex((p) => p.type === 'integer')
    const prefix = parts.slice(0, numberIndex).map((p) => p.value).join('')
    const lastNumber = parts.reduce((last, p, i) => (['integer', 'decimal', 'fraction', 'group'].includes(p.type) ? i : last), numberIndex)
    const suffix = parts.slice(lastNumber + 1).map((p) => p.value).join('')
    result = { prefix, suffix }
  } catch {
    // 브라우저가 모르는 통화 코드 → 코드 표기
  }
  affixCache.set(currency, result)
  return result
}

/** 기호·단위를 붙인 금액. '1400', 'KRW' → '1,400원', '100', 'USD' → '$100.00', '-5', 'JPY' → '-¥5' */
export function formatMoney(value: MoneyInput, currency: string, options?: NumberFormatOptions): string {
  const d = money(value)
  const digits = options ?? { fractionDigits: minorUnitsOf(currency) }
  const rounded = options ? d : roundToCurrency(d, currency)
  const text = formatNumber(rounded.abs(), digits)
  const negative = rounded.isNegative() && !rounded.isZero() && /[1-9]/.test(text)
  const sign = negative ? '-' : ''
  const unit = SUFFIX_UNITS[currency]
  if (unit) return `${sign}${text}${unit}`
  const { prefix, suffix } = currencyAffix(currency)
  return `${sign}${prefix}${text}${suffix}`
}
