import type { Money } from '@/core/money'
import { cached, holdsForeignCurrency, walletTypeOf, type Context, type Withdrawal } from './context'
import { applyRate, averageRate } from './rate'
import type { Rate, ValueKind } from './types'

/**
 * 평균환율과 인출 원가 (PRD '환율·원가 계산 규칙' 규칙 1, 2, 4).
 * 세 규칙이 서로를 참조하므로 한 파일에 둔다:
 *   현금 R(현금, 통화) ← 인출 원가 ← R(외화충전카드, 통화) 또는 R(통화)
 * 외화충전카드는 충전만 유입이고, 인출 유입은 현금 지갑만 받으므로 순환하지 않는다.
 */

/** 인출 원가 결과 */
export interface WithdrawalCost {
  kind: ValueKind
  /** 현금으로 옮겨가는 기준통화 원가 (수수료 포함). unavailable 이면 null */
  base_amount: Money | null
}

/**
 * 규칙 1. 지갑·통화별 평균환율 R(지갑, 통화) — 현금, 외화충전카드
 *   R(지갑, 통화) = Σ 유입 원가 ÷ Σ 유입 외화
 *   유입 = 이 지갑의 그 통화 충전·환전 + 이 지갑(현금)으로 들어온 인출
 *   원가를 계산할 수 없는 인출은 평균에서 뺀다(외화·원가 모두).
 * 그 통화의 유입이 없으면 null.
 */
export function walletCurrencyRate(ctx: Context, trip_wallet_id: string, currency: string): Rate | null {
  return cached(ctx, `R1:${trip_wallet_id}:${currency}`, () => {
    if (!holdsForeignCurrency(walletTypeOf(ctx, trip_wallet_id))) return null
    const parts: { base_amount: Money; amount: Money }[] = []
    for (const t of ctx.topups) {
      if (t.trip_wallet_id === trip_wallet_id && t.currency === currency && t.amount) {
        parts.push({ base_amount: t.base_amount, amount: t.amount })
      }
    }
    if (walletTypeOf(ctx, trip_wallet_id) === 'cash') {
      for (const w of ctx.withdrawals) {
        if (w.to_trip_wallet_id !== trip_wallet_id || w.currency !== currency) continue
        const cost = withdrawalCost(ctx, w)
        if (cost.base_amount) parts.push({ base_amount: cost.base_amount, amount: w.amount })
      }
    }
    return averageRate(parts)
  })
}

/**
 * 규칙 2. 통화별 평균환율 R(통화) — 표시용 + 임시 환산용
 *   R(통화) = Σ 외부 취득 원가 ÷ Σ 외부 취득 외화
 *   외부 취득 = 현금·외화충전카드의 그 통화 충전·환전
 *             + 체크/신용카드 인출(실제 원화 입력된 것) + 자동환전카드 인출
 *   외화충전카드 → 현금 인출은 같은 돈이 두 번 세지지 않도록 뺀다.
 *   원화 입력 전의 체크/신용카드 인출도 뺀다: 그 원가가 R(통화)로 임시 계산되므로
 *   넣어도 평균은 같고, 넣으면 계산이 순환한다.
 * 취득 기록이 하나도 없으면 null.
 */
export function currencyRate(ctx: Context, currency: string): Rate | null {
  return cached(ctx, `R2:${currency}`, () => {
    const parts: { base_amount: Money; amount: Money }[] = []
    for (const t of ctx.topups) {
      if (t.currency === currency && t.amount && holdsForeignCurrency(walletTypeOf(ctx, t.trip_wallet_id))) {
        parts.push({ base_amount: t.base_amount, amount: t.amount })
      }
    }
    for (const w of ctx.withdrawals) {
      if (w.currency !== currency || walletTypeOf(ctx, w.to_trip_wallet_id) !== 'cash') continue
      const from = walletTypeOf(ctx, w.from_trip_wallet_id)
      if (from === 'card' && w.base_amount) parts.push({ base_amount: w.base_amount, amount: w.amount })
      if (from === 'auto_exchange') {
        const cost = withdrawalCost(ctx, w)
        if (cost.base_amount) parts.push({ base_amount: cost.base_amount, amount: w.amount })
      }
    }
    return averageRate(parts)
  })
}

/** 수수료를 포함한 원가: (출금액 + 현지통화 수수료) × 환율 + 기준통화 수수료 */
function costWith(w: Withdrawal, convert: (foreign: Money) => Money): Money {
  return convert(w.amount.plus(w.local_fee)).plus(w.base_fee)
}

/**
 * 규칙 4. 인출 원가 (현금으로 옮겨가는 기준통화 원가)
 * - 체크/신용카드: 최종 원화 결제금액(수수료 포함) = 실제값.
 *   입력 전에는 (출금액 + 현지통화 수수료) × R(통화) + 원화 수수료 로 임시 계산 (사용자 결정 B: 수수료 포함).
 * - 외화충전카드: (출금액 + 현지통화 수수료) × R(카드, 통화) + 원화 수수료.
 *   카드에 그 통화 충전이 없으면 R(통화)로 계산한다(규칙 3의 '충전 기록 없는 지갑'과 같게).
 * - 자동환전카드: (출금액 + 현지통화 수수료) × 적용환율 + 원화 수수료. 적용환율이 없으면 계산 불가.
 * 출금액이 기준통화면 환율 1. 수수료 통화를 알 수 없으면 계산 불가.
 */
export function withdrawalCost(ctx: Context, w: Withdrawal): WithdrawalCost {
  return cached(ctx, `W:${w.withdrawal_id}`, (): WithdrawalCost => {
    const from = walletTypeOf(ctx, w.from_trip_wallet_id)
    if (from === 'card' && w.base_amount) return { kind: 'actual', base_amount: w.base_amount }
    if (w.fee_unknown) return { kind: 'unavailable', base_amount: null }
    if (w.currency === ctx.base_currency) return { kind: 'actual', base_amount: costWith(w, (x) => x) }

    let rate: Rate | null = null
    if (from === 'auto_exchange') {
      if (!w.exchange_rate) return { kind: 'unavailable', base_amount: null }
      return { kind: 'computed', base_amount: costWith(w, (x) => x.times(w.exchange_rate!)) }
    }
    if (from === 'fx_card') rate = walletCurrencyRate(ctx, w.from_trip_wallet_id, w.currency) ?? currencyRate(ctx, w.currency)
    if (from === 'card') rate = currencyRate(ctx, w.currency)
    if (!rate) return { kind: 'unavailable', base_amount: null }
    const r = rate
    return { kind: 'computed', base_amount: costWith(w, (x) => applyRate(r, x)) }
  })
}
