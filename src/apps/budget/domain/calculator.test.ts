import { describe, expect, it } from 'vitest'
import { money, roundToCurrency, type Money } from '@/core/money'
import { createTripCalculator } from './calculator'
import { TOKYO, TOKYO_CATEGORIES, TW } from './fixtures'
import { rateValue } from './rate'
import type { Rate, TripBudgetInput, WithdrawalInput } from './types'

/** Decimal 이 정확히 그 값인지 (반올림 없이) */
const eq = (actual: Money | null | undefined, expected: string) => {
  expect(actual, `기대값 ${expected}`).not.toBeNull()
  expect(actual!.toFixed()).toBe(money(expected).toFixed())
}
const rate = (r: Rate | null) => {
  expect(r).not.toBeNull()
  return rateValue(r!)
}

const withdrawal = (w: Partial<WithdrawalInput> & Pick<WithdrawalInput, 'withdrawal_id' | 'from_trip_wallet_id'>): WithdrawalInput => ({
  to_trip_wallet_id: 'CASH',
  occurred_at: '2026-01-01T00:00:00Z',
  currency: 'USD',
  amount: '100',
  fee_currency: null,
  fee_amount: null,
  exchange_rate: null,
  base_amount: null,
  ...w,
})

describe('PRD 스펙 예시 검증 (규칙 1, 4, 5)', () => {
  it('외화충전카드 → 현금: 카드 $90 · 1,100원, 현금 $100 · 1,210원', () => {
    const calc = createTripCalculator({
      base_currency: 'KRW',
      wallets: [
        { trip_wallet_id: 'FX', wallet_type: 'fx_card' },
        { trip_wallet_id: 'CASH', wallet_type: 'cash' },
      ],
      topups: [
        { topup_id: 'P1', trip_wallet_id: 'FX', occurred_at: '2026-01-01T00:00:00Z', currency: 'USD', amount: '100', base_amount: '100000' },
        { topup_id: 'P2', trip_wallet_id: 'FX', occurred_at: '2026-01-02T00:00:00Z', currency: 'USD', amount: '100', base_amount: '120000' },
      ],
      withdrawals: [withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'FX', fee_currency: 'USD', fee_amount: '10' })],
      expenses: [],
    })
    eq(rate(calc.walletCurrencyRate('FX', 'USD')), '1100')
    eq(calc.withdrawalCost('D1').base_amount, '121000')
    eq(rate(calc.walletCurrencyRate('CASH', 'USD')), '1210')

    const card = calc.walletBalance('FX')
    const cash = calc.walletBalance('CASH')
    expect(card.wallet_type === 'fx_card' && card.currencies.map((c) => [c.currency, c.amount.toFixed()])).toEqual([['USD', '90']])
    expect(cash.wallet_type === 'cash' && cash.currencies.map((c) => [c.currency, c.amount.toFixed()])).toEqual([['USD', '100']])
    // 인출해도 카드의 평균환율은 변하지 않는다
    expect(card.wallet_type === 'fx_card' && rateValue(card.currencies[0]!.rate!).toFixed()).toBe('1100')
  })

  it('체크/신용카드 인출: $100, 원화 결제 140,000원(수수료 포함) → 현금 $100 · 1,400원', () => {
    const calc = createTripCalculator({
      base_currency: 'KRW',
      wallets: [
        { trip_wallet_id: 'CARD', wallet_type: 'card' },
        { trip_wallet_id: 'CASH', wallet_type: 'cash' },
      ],
      topups: [],
      withdrawals: [withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'CARD', fee_currency: 'USD', fee_amount: '3', base_amount: '140000' })],
      expenses: [],
    })
    expect(calc.withdrawalCost('D1')).toMatchObject({ kind: 'actual' })
    eq(calc.withdrawalCost('D1').base_amount, '140000')
    eq(rate(calc.walletCurrencyRate('CASH', 'USD')), '1400')
    // 체크/신용카드 인출은 외부 취득이라 R(통화)에도 들어간다 (규칙 2)
    eq(rate(calc.currencyRate('USD')), '1400')
    expect(calc.walletBalance('CARD')).toEqual({ trip_wallet_id: 'CARD', wallet_type: 'card' })
  })

  it('자동환전카드 인출: $96 + 수수료 $4, 적용환율 1,350원 → 원화 135,000원 차감, 현금 $96 · 약 1,406원', () => {
    const calc = createTripCalculator({
      base_currency: 'KRW',
      wallets: [
        { trip_wallet_id: 'AUTO', wallet_type: 'auto_exchange' },
        { trip_wallet_id: 'CASH', wallet_type: 'cash' },
      ],
      topups: [{ topup_id: 'P1', trip_wallet_id: 'AUTO', occurred_at: '2026-01-01T00:00:00Z', currency: null, amount: null, base_amount: '200000' }],
      withdrawals: [
        withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'AUTO', amount: '96', fee_currency: 'USD', fee_amount: '4', exchange_rate: '1350' }),
      ],
      expenses: [],
    })
    eq(calc.withdrawalCost('D1').base_amount, '135000')
    const auto = calc.walletBalance('AUTO')
    expect(auto.wallet_type === 'auto_exchange' && auto.base_amount.toFixed()).toBe('65000')
    const cashRate = rate(calc.walletCurrencyRate('CASH', 'USD'))
    eq(cashRate, '1406.25')
    expect(roundToCurrency(cashRate, 'KRW').toFixed()).toBe('1406')
  })
})

describe('PRD 예시 데이터: 도쿄 여행 한 건 — 앱이 계산해서 보여주는 값', () => {
  const calc = createTripCalculator(TOKYO)

  it('트래블월렛 JPY 평균환율 = (100,000 + 120,000) ÷ 20,000 = 11.0원', () => {
    eq(rate(calc.walletCurrencyRate(TW.travelWallet, 'JPY')), '11')
  })

  it('인출 D1로 현금에 들어간 원가 = (10,000 + 수수료 1,000) × 11.0 = 121,000원', () => {
    expect(calc.withdrawalCost('D1')).toMatchObject({ kind: 'computed' })
    eq(calc.withdrawalCost('D1').base_amount, '121000')
  })

  it('현금 JPY 평균환율 = (90,000 + 121,000) ÷ 20,000 = 10.55원', () => {
    eq(rate(calc.walletCurrencyRate(TW.cash, 'JPY')), '10.55')
  })

  it('JPY 통화별 평균환율 = 310,000 ÷ 30,000 ≈ 10.33원 (인출 D1 제외)', () => {
    const r = calc.currencyRate('JPY')!
    eq(r.base_amount, '310000')
    eq(r.amount, '30000')
    expect(rateValue(r).toDecimalPlaces(2).toFixed()).toBe('10.33')
  })

  it('지출 E1~E4의 원화', () => {
    expect(calc.expenseBaseAmount('E1')).toMatchObject({ kind: 'actual' })
    eq(calc.expenseBaseAmount('E1').base_amount, '285000')
    eq(rate(calc.expenseBaseAmount('E1').rate), '9.5')

    expect(calc.expenseBaseAmount('E2')).toMatchObject({ kind: 'computed' })
    eq(calc.expenseBaseAmount('E2').base_amount, '12400')
    eq(calc.expenseBaseAmount('E3').base_amount, '52750')
    eq(calc.expenseBaseAmount('E4').base_amount, '33000')
  })

  it('총경비 383,150원, 계산값 3건 포함', () => {
    const t = calc.totalExpense()
    eq(t.total, '383150')
    eq(t.actual, '285000')
    eq(t.computed, '98150')
    expect(t.computed_count).toBe(3)
    expect(t.unavailable_count).toBe(0)
  })

  it('남은 금액: 트래블월렛 ¥6,000 · 66,000원, 현금 ¥15,000 · 158,250원, GLN 87,600원', () => {
    const tw = calc.walletBalance(TW.travelWallet)
    const cash = calc.walletBalance(TW.cash)
    const gln = calc.walletBalance(TW.gln)
    expect(tw.wallet_type === 'fx_card' && tw.currencies.map((c) => c.amount.toFixed())).toEqual(['6000'])
    expect(cash.wallet_type === 'cash' && cash.currencies.map((c) => c.amount.toFixed())).toEqual(['15000'])
    expect(gln.wallet_type === 'auto_exchange' && gln.base_amount.toFixed()).toBe('87600')
    expect(calc.walletBalance(TW.card).wallet_type).toBe('card')

    const value = (id: string) => {
      const b = calc.walletBalance(id)
      if (b.wallet_type !== 'cash' && b.wallet_type !== 'fx_card') throw new Error()
      const c = b.currencies[0]!
      return c.amount.times(rateValue(calc.balanceRate(id, c.currency)!))
    }
    eq(value(TW.travelWallet), '66000')
    eq(value(TW.cash), '158250')

    const remaining = calc.remainingAmount()
    eq(remaining.total, '311850') // 66,000 + 158,250 + 87,600
    expect(remaining.unavailable_count).toBe(0)
  })

  it('리포트: 카테고리별 합계 (소그룹 라멘은 식비로 묶을 수 있다)', () => {
    const byId = calc.totalsByCategory()
    eq(byId.get('C1')!.total, '285000')
    eq(byId.get('C21')!.total, '12400')
    const byGroup = calc.totalsByCategory(TOKYO_CATEGORIES)
    expect([...byGroup.keys()].sort()).toEqual(['C1', 'C2', 'C6'])
    eq(byGroup.get('C2')!.total, '65150')
    expect(byGroup.get('C2')!.computed_count).toBe(2)
  })

  it('리포트: 현지 날짜별 합계', () => {
    expect(calc.totalsByLocalDate().map((d) => [d.date, d.totals.total.toFixed()])).toEqual([
      ['2026-12-20', '297400'],
      ['2026-12-21', '52750'],
      ['2026-12-22', '33000'],
    ])
  })

  it('리포트: 환전 요약 (지갑·통화별 외화 합, 원화 합, 평균환율)', () => {
    expect(
      calc.exchangeSummary().map((r) => [r.trip_wallet_id, r.currency, r.amount?.toFixed() ?? null, r.base_amount.toFixed(), r.rate ? rateValue(r.rate).toFixed() : null]),
    ).toEqual([
      [TW.cash, 'JPY', '20000', '211000', '10.55'],
      [TW.travelWallet, 'JPY', '20000', '220000', '11'],
      [TW.gln, null, null, '100000', null],
    ])
  })
})

describe('입력 순서·늦은 입력·표시 불가', () => {
  const snapshot = (input: TripBudgetInput) => {
    const calc = createTripCalculator(input)
    return JSON.stringify({
      e: input.expenses.map((e) => e.expense_id).sort().map((id) => calc.expenseBaseAmount(id)),
      b: [...input.wallets].sort((a, b) => a.trip_wallet_id.localeCompare(b.trip_wallet_id)).map((w) => calc.walletBalance(w.trip_wallet_id)),
      t: calc.totalExpense(),
      r: calc.remainingAmount(),
    })
  }

  it('충전이 지출보다 늦게 입력돼도(배열 순서가 달라도) 결과가 같다', () => {
    const shuffled: TripBudgetInput = {
      ...TOKYO,
      wallets: [...TOKYO.wallets].reverse(),
      topups: [TOKYO.topups[3]!, TOKYO.topups[1]!, TOKYO.topups[2]!, TOKYO.topups[0]!],
      expenses: [...TOKYO.expenses].reverse(),
    }
    expect(snapshot(shuffled)).toBe(snapshot(TOKYO))
  })

  it('충전 P2가 여행 중(지출 뒤 일시)에 들어와도 저장값은 그대로, 평균환율·계산값만 새로 나온다', () => {
    const withoutP2 = createTripCalculator({ ...TOKYO, topups: TOKYO.topups.filter((t) => t.topup_id !== 'P2') })
    eq(rate(withoutP2.walletCurrencyRate(TW.travelWallet, 'JPY')), '10')
    eq(withoutP2.expenseBaseAmount('E4').base_amount, '30000')
    const lateP2 = createTripCalculator({
      ...TOKYO,
      topups: TOKYO.topups.map((t) => (t.topup_id === 'P2' ? { ...t, occurred_at: '2026-12-23T00:00:00Z' } : t)),
    })
    eq(lateP2.expenseBaseAmount('E4').base_amount, '33000')
  })

  it('취득 기록이 없는 통화의 지출은 원화 표시 불가, 총경비와 따로 센다', () => {
    const calc = createTripCalculator({
      ...TOKYO,
      expenses: [
        ...TOKYO.expenses,
        { expense_id: 'E5', trip_wallet_id: TW.card, category_id: 'C2', occurred_at: '2026-12-22T08:00:00Z', time_zone: 'Asia/Tokyo', currency: 'USD', amount: '10', base_amount: null },
        { expense_id: 'E6', trip_wallet_id: TW.cash, category_id: 'C2', occurred_at: '2026-12-22T08:00:00Z', time_zone: 'Asia/Tokyo', currency: 'USD', amount: '5', base_amount: null },
      ],
    })
    expect(calc.currencyRate('USD')).toBeNull()
    expect(calc.expenseBaseAmount('E5')).toEqual({ kind: 'unavailable', base_amount: null, rate: null })
    expect(calc.expenseBaseAmount('E6').kind).toBe('unavailable')
    const t = calc.totalExpense()
    eq(t.total, '383150')
    expect(t.unavailable_count).toBe(2)
    // 현금 USD 잔액 -$5 (마이너스 허용), 환율을 몰라 남은 금액에서 빠진다
    const cash = calc.walletBalance(TW.cash)
    expect(cash.wallet_type === 'cash' && cash.currencies.map((c) => [c.currency, c.amount.toFixed()])).toEqual([
      ['JPY', '15000'],
      ['USD', '-5'],
    ])
    expect(calc.remainingAmount().unavailable_count).toBe(1)
  })

  it('충전 기록이 없는 지갑의 지출은 R(통화)로 계산한다', () => {
    const calc = createTripCalculator({
      ...TOKYO,
      wallets: [...TOKYO.wallets, { trip_wallet_id: 'TW5', wallet_type: 'cash' }],
      expenses: [...TOKYO.expenses, { expense_id: 'E7', trip_wallet_id: 'TW5', category_id: 'C2', occurred_at: '2026-12-22T08:00:00Z', time_zone: 'Asia/Tokyo', currency: 'JPY', amount: '300', base_amount: null }],
    })
    eq(calc.expenseBaseAmount('E7').base_amount, '3100') // 300 × 310,000 ÷ 30,000
  })

  it('자동환전카드에 실제 원화를 입력하면 잔액과 총경비가 그 값으로 바뀐다', () => {
    const calc = createTripCalculator({
      ...TOKYO,
      expenses: TOKYO.expenses.map((e) => (e.expense_id === 'E2' ? { ...e, base_amount: '12000' } : e)),
    })
    expect(calc.expenseBaseAmount('E2')).toMatchObject({ kind: 'actual' })
    eq(rate(calc.expenseBaseAmount('E2').rate), '10')
    const gln = calc.walletBalance(TW.gln)
    expect(gln.wallet_type === 'auto_exchange' && gln.base_amount.toFixed()).toBe('88000')
    const t = calc.totalExpense()
    eq(t.total, '382750')
    expect(t.computed_count).toBe(2)
  })

  it('기준통화로 쓴 지출은 그대로 실제값 (기준통화가 KRW 가 아니어도)', () => {
    const calc = createTripCalculator({
      base_currency: 'USD',
      wallets: [{ trip_wallet_id: 'CARD', wallet_type: 'card' }],
      topups: [],
      withdrawals: [],
      expenses: [{ expense_id: 'E1', trip_wallet_id: 'CARD', category_id: 'C1', occurred_at: '2026-01-01T00:00:00Z', time_zone: 'America/New_York', currency: 'USD', amount: '12.34', base_amount: null }],
    })
    expect(calc.expenseBaseAmount('E1')).toMatchObject({ kind: 'actual' })
    eq(calc.totalExpense().total, '12.34')
  })
})

describe('인출 원가 세부 (규칙 4)', () => {
  const base = (withdrawals: WithdrawalInput[], extra: Partial<TripBudgetInput> = {}): TripBudgetInput => ({
    base_currency: 'KRW',
    wallets: [
      { trip_wallet_id: 'FX', wallet_type: 'fx_card' },
      { trip_wallet_id: 'CARD', wallet_type: 'card' },
      { trip_wallet_id: 'AUTO', wallet_type: 'auto_exchange' },
      { trip_wallet_id: 'CASH', wallet_type: 'cash' },
    ],
    topups: [{ topup_id: 'P1', trip_wallet_id: 'FX', occurred_at: '2026-01-01T00:00:00Z', currency: 'USD', amount: '200', base_amount: '220000' }],
    withdrawals,
    expenses: [],
    ...extra,
  })

  it('외화충전카드 + 원화 수수료: 출금액 × R(카드) + 수수료, 카드 잔액은 출금액만 준다', () => {
    const calc = createTripCalculator(base([withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'FX', fee_currency: 'KRW', fee_amount: '2000' })]))
    eq(calc.withdrawalCost('D1').base_amount, '112000')
    const fx = calc.walletBalance('FX')
    expect(fx.wallet_type === 'fx_card' && fx.currencies[0]!.amount.toFixed()).toBe('100')
  })

  it('자동환전카드 + 원화 수수료: 출금액 × 적용환율 + 수수료', () => {
    const calc = createTripCalculator(base([withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'AUTO', exchange_rate: '1350', fee_currency: 'KRW', fee_amount: '3000' })]))
    eq(calc.withdrawalCost('D1').base_amount, '138000')
    const auto = calc.walletBalance('AUTO')
    expect(auto.wallet_type === 'auto_exchange' && auto.base_amount.toFixed()).toBe('-138000')
  })

  it('자동환전카드인데 적용환율이 없으면 계산 불가 → 잔액 미반영 건수', () => {
    const calc = createTripCalculator(base([withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'AUTO' })]))
    expect(calc.withdrawalCost('D1').kind).toBe('unavailable')
    const auto = calc.walletBalance('AUTO')
    expect(auto.wallet_type === 'auto_exchange' && auto.unreflected_count).toBe(1)
  })

  it('체크/신용카드 원화 입력 전: (출금액 + 현지 수수료) × R(통화) 로 임시 계산 (수수료 포함, 사용자 결정 B)', () => {
    const calc = createTripCalculator(base([withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'CARD', fee_currency: 'USD', fee_amount: '5' })]))
    expect(calc.withdrawalCost('D1').kind).toBe('computed')
    eq(calc.withdrawalCost('D1').base_amount, '115500') // 105 × 1,100
    // 원화 입력 전 카드 인출은 R(통화)에 넣지 않는다
    eq(rate(calc.currencyRate('USD')), '1100')
    eq(rate(calc.walletCurrencyRate('CASH', 'USD')), '1155')
  })

  it('체크/신용카드 원화 입력 전 + 원화 수수료: 출금액 × R(통화) + 수수료', () => {
    const calc = createTripCalculator(base([withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'CARD', fee_currency: 'KRW', fee_amount: '3000' })]))
    eq(calc.withdrawalCost('D1').base_amount, '113000')
  })

  it('체크/신용카드 원화 입력 전인데 그 통화 취득 기록이 없으면 계산 불가', () => {
    const calc = createTripCalculator(base([withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'CARD', currency: 'EUR' })]))
    expect(calc.withdrawalCost('D1').kind).toBe('unavailable')
    expect(calc.walletCurrencyRate('CASH', 'EUR')).toBeNull()
  })

  it('외화충전카드 → 현금 인출은 R(통화)에서 빠진다', () => {
    const calc = createTripCalculator(base([withdrawal({ withdrawal_id: 'D1', from_trip_wallet_id: 'FX' })]))
    eq(calc.currencyRate('USD')!.amount, '200')
  })
})

describe('현지 날짜', () => {
  it('UTC 날짜가 아니라 지출의 time_zone 날짜로 묶는다', () => {
    const calc = createTripCalculator({
      ...TOKYO,
      expenses: [{ ...TOKYO.expenses[0]!, occurred_at: '2026-12-20T16:30:00Z' }], // 도쿄 12-21 01:30
    })
    expect(calc.totalsByLocalDate().map((d) => d.date)).toEqual(['2026-12-21'])
  })
})
