import { describe, expect, it } from 'vitest'
import { matchesRow, newId, stampCreate, stampDelete, stampUpdate } from './common'
import { ConflictError } from './repository'
import { detectDataMode } from '.'
import type { CommonColumns } from './types'

interface Wallet extends CommonColumns {
  wallet_id: string
  wallet_name: string
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('공통 컬럼 처리', () => {
  it('UUID v4 를 만든다', () => {
    expect(newId()).toMatch(UUID_V4)
    expect(newId()).not.toBe(newId())
  })

  it('새 행: 기본키·user_id·version=1·일시·deleted_at=null 을 채운다', () => {
    const row = stampCreate<'budget_wallets', Wallet>('budget_wallets', { wallet_name: '현금' }, 'U1', '2026-12-07T00:00:00.000Z')
    expect(row.wallet_id).toMatch(UUID_V4)
    expect(row).toMatchObject({
      wallet_name: '현금',
      user_id: 'U1',
      version: 1,
      created_at: '2026-12-07T00:00:00.000Z',
      updated_at: '2026-12-07T00:00:00.000Z',
      deleted_at: null,
    })
  })

  it('넘겨준 기본키는 그대로 쓴다 (클라이언트 생성 UUID)', () => {
    const row = stampCreate<'budget_wallets', Wallet>('budget_wallets', { wallet_id: 'W1', wallet_name: '현금' }, 'U1')
    expect(row.wallet_id).toBe('W1')
  })

  it('profiles 는 기본키가 user_id', () => {
    type Profile = CommonColumns & { nickname: string }
    const row = stampCreate<'profiles', Profile>('profiles', { nickname: '여행자' }, 'U1')
    expect(row.user_id).toBe('U1')
  })

  it('수정: version +1, updated_at 갱신, 공통 컬럼·기본키는 바꿀 수 없다', () => {
    const row = stampCreate<'budget_wallets', Wallet>('budget_wallets', { wallet_id: 'W1', wallet_name: '현금' }, 'U1', 't0')
    const patch = { wallet_name: '지갑', wallet_id: 'X', user_id: 'X', version: 99 } as unknown as { wallet_name: string }
    const next = stampUpdate<'budget_wallets', Wallet>('budget_wallets', row, patch, { now: 't1' })
    expect(next).toMatchObject({ wallet_id: 'W1', user_id: 'U1', wallet_name: '지갑', version: 2, created_at: 't0', updated_at: 't1' })
  })

  it('수정: expectedVersion 이 다르면 ConflictError', () => {
    const row = stampCreate<'budget_wallets', Wallet>('budget_wallets', { wallet_name: '현금' }, 'U1')
    expect(() => stampUpdate('budget_wallets', row, { wallet_name: 'x' }, { expectedVersion: 5 })).toThrow(ConflictError)
  })

  it('소프트 삭제: deleted_at 채우고 version +1, 목록에서 빠진다', () => {
    const row = stampCreate<'budget_wallets', Wallet>('budget_wallets', { wallet_name: '현금' }, 'U1', 't0')
    const deleted = stampDelete(row, 't1')
    expect(deleted).toMatchObject({ deleted_at: 't1', updated_at: 't1', version: 2 })
    expect(matchesRow(deleted)).toBe(false)
    expect(matchesRow(deleted, { includeDeleted: true })).toBe(true)
    expect(stampDelete(deleted, 't2')).toBe(deleted)
  })
})

describe('저장 모드 선택', () => {
  it('URL·anon key 가 모두 있어야 서버 모드', () => {
    expect(detectDataMode({})).toBe('local')
    expect(detectDataMode({ VITE_SUPABASE_URL: 'https://x.supabase.co' })).toBe('local')
    expect(detectDataMode({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'k' })).toBe('server')
  })
})
