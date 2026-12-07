import type { CommonColumns } from '@/core/data'

/** trips 행 (PRD '데이터 모델' > trips). 가계부·일기가 함께 쓰는 공통 테이블. 테이블·화면은 5단계 */
export interface Trip extends CommonColumns {
  trip_id: string
  trip_name: string
  /** 여행 시작일 (date, 'YYYY-MM-DD') */
  start_date: string
  /** 여행 종료일 (date, 'YYYY-MM-DD') */
  end_date: string
  /** 여행 기준통화 (생성 후 변경 불가) */
  base_currency: string
  country_codes: string[]
  local_currencies: string[]
  used_currencies: string[]
}

/** trip_legs 행 (PRD '데이터 모델' > trip_legs). 다중 국가 여행의 기간별 기본 통화 */
export interface TripLeg extends CommonColumns {
  trip_leg_id: string
  trip_id: string
  country_code: string
  start_date: string
  end_date: string
  default_currency: string
}
