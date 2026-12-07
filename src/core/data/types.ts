/**
 * 데이터 계층 공통 타입. 컬럼 이름은 DB 와 같은 snake_case 를 그대로 쓴다.
 * (PRD '데이터 모델' > 컬럼명 규칙)
 */

/** 모든 테이블의 공통 컬럼 (기본키 제외) */
export interface CommonColumns {
  /** 소유 사용자 ID */
  user_id: string
  /** 동기화용 행 버전 (수정마다 1 증가) */
  version: number
  /** 생성 일시 (ISO 8601) */
  created_at: string
  /** 수정 일시 (ISO 8601) */
  updated_at: string
  /** 삭제 일시 (소프트 삭제, null 이면 유효) */
  deleted_at: string | null
}

export const COMMON_COLUMN_NAMES = ['user_id', 'version', 'created_at', 'updated_at', 'deleted_at'] as const

/** 테이블 이름과 기본키 컬럼. 테이블을 추가할 때 여기에 먼저 등록한다. */
export const TABLE_PRIMARY_KEYS = {
  profiles: 'user_id',
  trips: 'trip_id',
  trip_legs: 'trip_leg_id',
  budget_wallets: 'wallet_id',
  budget_categories: 'category_id',
  budget_trip_wallets: 'trip_wallet_id',
  budget_topups: 'topup_id',
  budget_withdrawals: 'withdrawal_id',
  budget_expenses: 'expense_id',
} as const

export type TableName = keyof typeof TABLE_PRIMARY_KEYS
export type PrimaryKeyOf<N extends TableName> = (typeof TABLE_PRIMARY_KEYS)[N]

export const TABLE_NAMES = Object.keys(TABLE_PRIMARY_KEYS) as TableName[]

/**
 * JSON 백업에 들어가는 테이블. 새 테이블을 만들면(마이그레이션 + 위 TABLE_PRIMARY_KEYS) 여기에 한 줄 추가한다.
 * 순서 = 가져오기 순서: 참조되는 테이블(부모)이 앞에 온다.
 * 아직 서버에 만들지 않은 테이블을 넣으면 서버 모드 내보내기가 실패하니, 그 단계에서 추가할 것.
 */
export const BACKUP_TABLES: readonly TableName[] = ['profiles', 'budget_wallets', 'budget_categories']

/** 화면에 보여줄 테이블 이름 (백업 미리보기 등) */
export const TABLE_LABELS: Record<TableName, string> = {
  profiles: '프로필',
  trips: '여행',
  trip_legs: '여행 구간',
  budget_wallets: '내 지갑',
  budget_categories: '지출 카테고리',
  budget_trip_wallets: '여행 지갑',
  budget_topups: '충전·환전',
  budget_withdrawals: '인출',
  budget_expenses: '지출',
}

/** 테이블 N 의 행 타입이 갖춰야 할 최소 모양: 공통 컬럼 + 기본키(UUID 문자열) */
export type RowOf<N extends TableName> = CommonColumns & { [K in PrimaryKeyOf<N>]: string }

/** 새 행을 만들 때 넘기는 값: 공통 컬럼은 저장소가 채우고, 기본키는 생략하면 UUID 를 만든다 */
export type CreateInput<N extends TableName, T extends RowOf<N>> = Omit<T, keyof CommonColumns | PrimaryKeyOf<N>> &
  Partial<Pick<T, PrimaryKeyOf<N>>>

/** 수정할 때 넘기는 값: 공통 컬럼과 기본키는 바꿀 수 없다 */
export type UpdateInput<N extends TableName, T extends RowOf<N>> = Partial<
  Omit<T, keyof CommonColumns | PrimaryKeyOf<N>>
>

/** JSON 백업 파일 형태 (PRD '설정 > 백업'). 키는 DB 테이블 이름 그대로. */
export interface BackupFile {
  schemaVersion: number
  exportedAt: string
  tables: Partial<Record<TableName, Record<string, unknown>[]>>
}

export type ImportMode = 'merge' | 'replace'

export type DataMode = 'local' | 'server'
