import { describe, expect, it } from 'vitest'
import {
  computeRate,
  convertToBase,
  formatAmount,
  formatMoney,
  formatNumber,
  formatRate,
  money,
  parseAmount,
  roundToCurrency,
  safeDivide,
  sum,
  toStorage,
} from '.'

describe('decimal 연산', () => {
  it('부동소수점 오차가 없다', () => {
    expect(money('0.1').plus('0.2').toFixed()).toBe('0.3')
    expect(sum(['0.1', '0.2', '0.3']).toFixed()).toBe('0.6')
  })

  it('0으로 나누면 null', () => {
    expect(safeDivide('100', '0')).toBeNull()
    expect(safeDivide('220000', '200')?.toFixed()).toBe('1100')
  })

  it('저장용 문자열은 지수 표기를 쓰지 않는다', () => {
    expect(toStorage(money('1e21'))).toBe('1000000000000000000000')
    expect(toStorage(money('0.0000001'))).toBe('0.0000001')
  })

  it('입력 문자열 해석: 쉼표·공백 무시, 숫자가 아니면 null', () => {
    expect(parseAmount('1,234.5')?.toFixed()).toBe('1234.5')
    expect(parseAmount(' 30 000 ')?.toFixed()).toBe('30000')
    expect(parseAmount('.5')?.toFixed()).toBe('0.5')
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('1.2.3')).toBeNull()
  })
})

describe('통화별 자릿수', () => {
  it('KRW·JPY 0자리, USD 2자리, KWD 3자리로 반올림(ROUND_HALF_UP)', () => {
    expect(roundToCurrency('1234.5', 'KRW').toFixed()).toBe('1235')
    expect(roundToCurrency('1234.4', 'JPY').toFixed()).toBe('1234')
    expect(roundToCurrency('1.005', 'USD').toFixed()).toBe('1.01')
    expect(roundToCurrency('1.2345', 'KWD').toFixed()).toBe('1.235')
  })

  it('formatAmount: 천 단위 쉼표 + 통화 자릿수', () => {
    expect(formatAmount('1234567.891', 'KRW')).toBe('1,234,568')
    expect(formatAmount('1234.5', 'USD')).toBe('1,234.50')
    expect(formatAmount('-1234.5', 'USD')).toBe('-1,234.50')
    expect(formatAmount('0', 'USD')).toBe('0.00')
  })

  it('formatNumber: -0 은 0', () => {
    expect(formatNumber('-0.001', { fractionDigits: 0 })).toBe('0')
  })

  it('formatMoney: KRW 는 원, 외화는 기호', () => {
    expect(formatMoney('12340', 'KRW')).toBe('12,340원')
    expect(formatMoney('-500', 'KRW')).toBe('-500원')
    expect(formatMoney('100', 'USD')).toBe('$100.00')
    expect(formatMoney('6000', 'JPY')).toBe('¥6,000')
    expect(formatMoney('-5', 'JPY')).toBe('-¥5')
    expect(formatMoney('10', 'EUR')).toBe('€10.00')
  })
})

describe('환율', () => {
  it('환율 = 기준통화 ÷ 외화', () => {
    expect(computeRate('285000', '30000')?.toFixed()).toBe('9.5')
    expect(computeRate('1000', '0')).toBeNull()
  })

  it('환산 = 외화 × 환율 (PRD 예시: ¥5,000 × 10.55 = 52,750원)', () => {
    expect(convertToBase('5000', '10.55').toFixed()).toBe('52750')
  })

  it('표기는 외화 1단위당 기준통화, JPY 는 100단위', () => {
    expect(formatRate('1400', 'USD', 'KRW')).toBe('1 USD = 1,400원')
    expect(formatRate('11', 'JPY', 'KRW')).toBe('100 JPY = 1,100원')
    expect(formatRate('10.5533', 'JPY', 'KRW')).toBe('100 JPY = 1,055.33원')
    expect(formatRate('1406.25', 'USD', 'KRW')).toBe('1 USD = 1,406.25원')
  })

  it('기준통화가 KRW 가 아니어도 같은 방식', () => {
    expect(formatRate('0.000712345', 'KRW', 'USD')).toBe('1 KRW = $0.0007123')
    expect(formatRate('1.08', 'EUR', 'USD')).toBe('1 EUR = $1.08')
  })
})
