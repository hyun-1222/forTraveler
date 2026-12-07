import { ZERO, type Money } from '@/core/money'
import { withdrawalCost } from './cost'
import { holdsForeignCurrency, walletTypeOf, type Context, type Expense } from './context'
import { makeRate } from './rate'
import { totalExpense, type TotalExpense } from './totals'
import type { Rate } from './types'

/** 리포트용 합계 (PRD '기능 요구사항 7. 리포트'). 지출 원화는 규칙 3, 합계 방식은 규칙 6과 같다. */

/** 카테고리별 합계. 키는 지출에 저장된 category_id (대그룹 또는 소그룹) */
export function totalsByCategory(ctx: Context): Map<string, TotalExpense> {
  const ids = [...new Set(ctx.expenses.map((e) => e.category_id))].sort()
  return new Map(ids.map((id) => [id, totalExpense(ctx, (e) => e.category_id === id)]))
}

/** 소그룹 합계를 대그룹으로 묶는다. categories: { category_id, parent_category_id } 목록 */
export function rollUpToGroups(
  totals: ReadonlyMap<string, TotalExpense>,
  categories: readonly { category_id: string; parent_category_id: string | null }[],
): Map<string, TotalExpense> {
  const parentOf = new Map(categories.map((c) => [c.category_id, c.parent_category_id]))
  const out = new Map<string, TotalExpense>()
  for (const [id, t] of totals) {
    const groupId = parentOf.get(id) ?? id
    out.set(groupId, addTotals(out.get(groupId), t))
  }
  return out
}

function addTotals(a: TotalExpense | undefined, b: TotalExpense): TotalExpense {
  if (!a) return b
  return {
    total: a.total.plus(b.total),
    actual: a.actual.plus(b.actual),
    computed: a.computed.plus(b.computed),
    computed_count: a.computed_count + b.computed_count,
    unavailable_count: a.unavailable_count + b.unavailable_count,
  }
}

/** 지출 일시를 그 지출의 현지 시간대(time_zone) 날짜로: 'YYYY-MM-DD' */
export function localDateOf(e: Pick<Expense, 'occurred_at' | 'time_zone'>): string {
  // en-CA 는 YYYY-MM-DD 형식으로 나온다
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: e.time_zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(e.occurred_at))
}

/** 현지 날짜별 합계 (날짜순) */
export function totalsByLocalDate(ctx: Context): { date: string; totals: TotalExpense }[] {
  const dates = [...new Set(ctx.expenses.map(localDateOf))].sort()
  return dates.map((date) => ({ date, totals: totalExpense(ctx, (e) => localDateOf(e) === date) }))
}

/** 환전 요약 한 줄: 지갑·통화별 취득(충전·환전 + 들어온 인출) */
export interface ExchangeSummary {
  trip_wallet_id: string
  /** 자동환전카드는 null (원화 충전만) */
  currency: string | null
  /** 취득 외화 합 (자동환전카드는 null) */
  amount: Money | null
  /** 취득 원가 합 (기준통화) */
  base_amount: Money
  /** 평균환율 = 원가 합 ÷ 외화 합 (규칙 1과 같은 값). 자동환전카드는 null */
  rate: Rate | null
  /** 원가를 몰라 합계에서 뺀 인출 건수 */
  unavailable_count: number
}

/** 환전 요약: 현금·외화충전카드는 지갑·통화별, 자동환전카드는 원화 충전 합. 지갑 ID·통화순 */
export function exchangeSummary(ctx: Context): ExchangeSummary[] {
  const rows = new Map<string, ExchangeSummary>()
  const row = (trip_wallet_id: string, currency: string | null) => {
    const key = `${trip_wallet_id}:${currency ?? ''}`
    let r = rows.get(key)
    if (!r) {
      r = { trip_wallet_id, currency, amount: currency ? ZERO : null, base_amount: ZERO, rate: null, unavailable_count: 0 }
      rows.set(key, r)
    }
    return r
  }
  for (const t of ctx.topups) {
    const type = walletTypeOf(ctx, t.trip_wallet_id)
    if (type === 'auto_exchange') row(t.trip_wallet_id, null).base_amount = row(t.trip_wallet_id, null).base_amount.plus(t.base_amount)
    else if (holdsForeignCurrency(type) && t.currency && t.amount) {
      const r = row(t.trip_wallet_id, t.currency)
      r.amount = r.amount!.plus(t.amount)
      r.base_amount = r.base_amount.plus(t.base_amount)
    }
  }
  for (const w of ctx.withdrawals) {
    if (walletTypeOf(ctx, w.to_trip_wallet_id) !== 'cash') continue
    const r = row(w.to_trip_wallet_id, w.currency)
    const cost = withdrawalCost(ctx, w)
    if (!cost.base_amount) {
      r.unavailable_count++
      continue
    }
    r.amount = r.amount!.plus(w.amount)
    r.base_amount = r.base_amount.plus(cost.base_amount)
  }
  return [...rows.values()]
    .map((r) => ({ ...r, rate: r.amount ? makeRate(r.base_amount, r.amount) : null }))
    .sort((a, b) => a.trip_wallet_id.localeCompare(b.trip_wallet_id) || (a.currency ?? '').localeCompare(b.currency ?? ''))
}

