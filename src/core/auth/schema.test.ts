import { describe, expect, it } from 'vitest'
import { signInSchema, signUpSchema } from './schema'

const valid = {
  email: 'traveler@example.com',
  password: 'abcd1234',
  password_confirm: 'abcd1234',
  nickname: '여행자',
  country_code: 'KR',
  base_currency: 'KRW',
}

/** 실패한 필드 이름 → 첫 오류 문구 */
function errorsOf(input: unknown): Record<string, string> {
  const result = signUpSchema.safeParse(input)
  if (result.success) return {}
  const out: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = String(issue.path[0])
    out[key] ??= issue.message
  }
  return out
}

describe('가입 폼 검증', () => {
  it('올바른 값은 통과하고, 이메일·닉네임 앞뒤 공백은 지운다', () => {
    const parsed = signUpSchema.parse({ ...valid, email: '  traveler@example.com ', nickname: ' 여행자 ' })
    expect(parsed.email).toBe('traveler@example.com')
    expect(parsed.nickname).toBe('여행자')
  })

  it('이메일: 비면 입력 요청, 형식이 틀리면 형식 오류', () => {
    expect(errorsOf({ ...valid, email: '' }).email).toBe('이메일을 입력해 주세요.')
    expect(errorsOf({ ...valid, email: 'not-an-email' }).email).toBe('이메일 형식이 아니에요.')
  })

  it('비밀번호: 8자 이상', () => {
    expect(errorsOf({ ...valid, password: 'abc1234', password_confirm: 'abc1234' }).password).toBe(
      '비밀번호는 8자 이상이어야 해요.',
    )
    expect(errorsOf({ ...valid, password: '12345678', password_confirm: '12345678' })).toEqual({})
  })

  it('비밀번호 확인: 다르면 확인 칸에 오류', () => {
    expect(errorsOf({ ...valid, password_confirm: 'abcd12345' }).password_confirm).toBe('비밀번호가 서로 달라요.')
    expect(errorsOf({ ...valid, password_confirm: '' }).password_confirm).toBe('비밀번호를 한 번 더 입력해 주세요.')
  })

  it('닉네임: 1~20자 (공백만은 안 됨, 이모지도 한 글자)', () => {
    expect(errorsOf({ ...valid, nickname: '   ' }).nickname).toBe('닉네임을 입력해 주세요.')
    expect(errorsOf({ ...valid, nickname: '가'.repeat(20) })).toEqual({})
    expect(errorsOf({ ...valid, nickname: '가'.repeat(21) }).nickname).toBe('닉네임은 20자 이하로 입력해 주세요.')
    expect(errorsOf({ ...valid, nickname: '✈️'.repeat(10) }).nickname).toBeUndefined()
  })

  it('국가·기준통화: 필수, 목록에 있는 코드만', () => {
    expect(errorsOf({ ...valid, country_code: '' }).country_code).toBe('국가를 골라 주세요.')
    expect(errorsOf({ ...valid, country_code: 'XX' }).country_code).toBe('목록에 있는 국가를 골라 주세요.')
    expect(errorsOf({ ...valid, base_currency: '' }).base_currency).toBe('기준통화를 골라 주세요.')
    expect(errorsOf({ ...valid, base_currency: 'ABC' }).base_currency).toBe('목록에 있는 통화를 골라 주세요.')
  })

  it('기준통화는 국가와 달라도 된다 (직접 변경 가능)', () => {
    expect(errorsOf({ ...valid, country_code: 'KR', base_currency: 'USD' })).toEqual({})
  })
})

describe('로그인 폼 검증', () => {
  it('이메일 형식, 비밀번호 필수', () => {
    expect(signInSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true)
    expect(signInSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false)
    expect(signInSchema.safeParse({ email: 'ab', password: 'x' }).success).toBe(false)
  })
})
