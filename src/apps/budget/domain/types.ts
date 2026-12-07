import type { CommonColumns } from '@/core/data'
import type { Money, MoneyInput } from '@/core/money'
import type { WalletType } from '../wallets/types'

/**
 * 계산 엔진의 입력 타입. 컬럼 이름은 PRD '데이터 모델' 그대로(snake_case).
 * 금액(numeric) 컬럼은 DB·JSON 에서 오는 문자열 또는 Decimal 로 받는다(number 금지).
 *
 * 계산 함수는 필요한 컬럼만 받도록 *Input 타입을 쓰고, 저장된 행 전체는 *Row 타입이다.
 */

export type { WalletType }

/** 여행 지갑: budget_trip_wallets 행 + 연결된 내 지갑의 종류(budget_wallets.wallet_type) */
export interface TripWalletInput {
  trip_wallet_id: string
  wallet_type: WalletType
}

export interface TripWalletRow extends CommonColumns {
  trip_wallet_id: string
  trip_id: string
  wallet_id: string
}

/** 충전·환전 (budget_topups) */
export interface TopupInput {
  topup_id: string
  trip_wallet_id: string
  occurred_at: string
  /** 충전 통화 (자동환전카드는 null) */
  currency: string | null
  /** 충전 외화 금액 (자동환전카드는 null) */
  amount: MoneyInput | null
  /** 지불한 기준통화 금액 */
  base_amount: MoneyInput
}

export interface TopupRow extends TopupInput, CommonColumns {
  trip_id: string
  time_zone: string
  country_code: string | null
  memo: string | null
}

/** 인출: 카드 → 현금 (budget_withdrawals) */
export interface WithdrawalInput {
  withdrawal_id: string
  from_trip_wallet_id: string
  to_trip_wallet_id: string
  occurred_at: string
  currency: string
  /** 인출 외화 금액 (수수료 제외) */
  amount: MoneyInput
  /** 수수료 통화: 기준통화 또는 인출 통화. null 이면 인출 통화로 본다 */
  fee_currency: string | null
  fee_amount: MoneyInput | null
  /** 적용 환율 (자동환전카드만) */
  exchange_rate: MoneyInput | null
  /** 최종 기준통화 결제금액, 수수료 포함 (체크/신용카드만, 나중 입력 가능) */
  base_amount: MoneyInput | null
}

export interface WithdrawalRow extends WithdrawalInput, CommonColumns {
  trip_id: string
  time_zone: string
  country_code: string | null
  memo: string | null
}

/** 지출 (budget_expenses) */
export interface ExpenseInput {
  expense_id: string
  trip_wallet_id: string
  category_id: string
  occurred_at: string
  /** 지출 당시 현지 시간대 (IANA). 날짜별 합계의 기준 */
  time_zone: string
  currency: string
  amount: MoneyInput
  /** 실제 결제 기준통화 금액 (체크/신용·자동환전카드만, 나중 입력 가능) */
  base_amount: MoneyInput | null
}

export interface ExpenseRow extends ExpenseInput, CommonColumns {
  trip_id: string
  memo: string | null
  source: 'manual' | 'bulk'
  import_batch_id: string | null
}

/** 여행 하나의 계산 입력 */
export interface TripBudgetInput {
  /** 여행 기준통화 (trips.base_currency). KRW 를 가정하지 않는다 */
  base_currency: string
  wallets: readonly TripWalletInput[]
  topups: readonly TopupInput[]
  withdrawals: readonly WithdrawalInput[]
  expenses: readonly ExpenseInput[]
}

/**
 * 평균환율. 나눈 값 대신 분자(원가 합)와 분모(외화 합)를 그대로 들고 다닌다.
 * 곱할 때 '외화 × 원가 ÷ 외화합' 순서로 계산해서 나눗셈 오차가 쌓이지 않게 한다.
 * (예: 1,200 × 310,000 ÷ 30,000 = 12,400 이 정확히 나온다)
 */
export interface Rate {
  /** Σ 원가 (기준통화) */
  base_amount: Money
  /** Σ 외화 (0이 아님) */
  amount: Money
}

/** 계산 결과의 성격: 사용자가 입력한 실제값 / 평균환율로 계산한 값 / 계산 불가 */
export type ValueKind = 'actual' | 'computed' | 'unavailable'
