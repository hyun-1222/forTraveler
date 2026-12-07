import Dexie, { type Table } from 'dexie'
import { TABLE_PRIMARY_KEYS, type TableName } from '../types'

/**
 * 로컬 모드 저장소 (IndexedDB). 테이블 이름·기본키는 DB 와 같다.
 * 인덱스는 조회에 쓰는 컬럼만. 스키마를 바꿀 때는 version 을 올리고 아래에 새 stores 를 추가한다.
 */
const INDEXES: Record<TableName, string[]> = {
  profiles: [],
  trips: ['user_id', 'start_date'],
  trip_legs: ['user_id', 'trip_id'],
  budget_wallets: ['user_id'],
  budget_categories: ['user_id', 'parent_category_id'],
  budget_trip_wallets: ['user_id', 'trip_id', 'wallet_id'],
  budget_topups: ['user_id', 'trip_id', 'trip_wallet_id'],
  budget_withdrawals: ['user_id', 'trip_id', 'from_trip_wallet_id', 'to_trip_wallet_id'],
  budget_expenses: ['user_id', 'trip_id', 'trip_wallet_id', 'category_id', 'occurred_at'],
}

function schemaV1(): Record<string, string> {
  return Object.fromEntries(
    (Object.keys(TABLE_PRIMARY_KEYS) as TableName[]).map((name) => [
      name,
      [TABLE_PRIMARY_KEYS[name], ...INDEXES[name]].join(', '),
    ]),
  )
}

export class LocalDatabase extends Dexie {
  constructor(name = 'fortraveler') {
    super(name)
    this.version(1).stores(schemaV1())
  }

  rows(name: TableName): Table<Record<string, unknown>, string> {
    return this.table(name)
  }
}
