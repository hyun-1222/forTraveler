import { describe, expect, it } from 'vitest'
import { flagEmoji } from './flag'
import { countryLabel, currencyLabel, groupOptions, getCountryOptions, searchCountries, searchCurrencies } from './search'

const codes = (list: { country_code: string }[]) => list.map((o) => o.country_code)

describe('표기', () => {
  it('국기 이모지는 국가 코드로 만든다', () => {
    expect(flagEmoji('JP')).toBe('🇯🇵')
    expect(flagEmoji('eu')).toBe('🇪🇺')
  })

  it("국가 '🇯🇵 일본', 통화 '🇯🇵 일본 · JPY'", () => {
    expect(countryLabel('JP')).toBe('🇯🇵 일본')
    expect(currencyLabel('JPY')).toBe('🇯🇵 일본 · JPY')
    expect(currencyLabel('USD')).toBe('🇺🇸 미국 · USD')
    expect(currencyLabel('EUR')).toBe('🇪🇺 유럽연합 · EUR')
  })
})

describe('국가 검색', () => {
  it('한글 이름', () => {
    expect(codes(searchCountries('일본'))[0]).toBe('JP')
    expect(codes(searchCountries('베트'))).toContain('VN')
  })

  it('영문 이름 (대소문자 무시)', () => {
    expect(codes(searchCountries('japan'))[0]).toBe('JP')
    expect(codes(searchCountries('FRANCE'))[0]).toBe('FR')
  })

  it('국가 코드', () => {
    expect(codes(searchCountries('jp'))[0]).toBe('JP')
    expect(codes(searchCountries('KR'))[0]).toBe('KR')
  })

  it('통화 코드: 대표 나라가 맨 위, 그 통화를 쓰는 나라도 모두 나온다', () => {
    expect(codes(searchCountries('JPY'))[0]).toBe('JP')
    const usd = codes(searchCountries('usd'))
    expect(usd[0]).toBe('US')
    expect(usd).toEqual(expect.arrayContaining(['EC', 'SV', 'GU', 'MP']))
    const eur = codes(searchCountries('EUR'))
    expect(eur).toEqual(expect.arrayContaining(['FR', 'DE', 'IT', 'ES']))
  })

  it('별칭: 사이판, 터키, 두바이', () => {
    expect(codes(searchCountries('사이판'))[0]).toBe('MP')
    expect(codes(searchCountries('터키'))[0]).toBe('TR')
    expect(codes(searchCountries('두바이'))[0]).toBe('AE')
  })

  it('공백·대소문자를 무시하고, 맞는 게 없으면 빈 목록', () => {
    expect(codes(searchCountries(' 일 본 '))[0]).toBe('JP')
    expect(searchCountries('zzzz없는나라')).toEqual([])
  })

  it('빈 검색어면 전체 목록 (그룹 순서)', () => {
    const all = searchCountries('')
    expect(all).toHaveLength(249)
    expect(all[0]?.country_code).toBe('KR')
  })
})

describe('통화 검색', () => {
  const cur = (q: string) => searchCurrencies(q).map((o) => o.currency)

  it('통화 코드', () => {
    expect(cur('jpy')[0]).toBe('JPY')
    expect(cur('USD')[0]).toBe('USD')
  })

  it('나라 이름으로 그 나라 통화를 찾는다', () => {
    expect(cur('일본')[0]).toBe('JPY')
    expect(cur('프랑스')).toContain('EUR')
    expect(cur('thailand')[0]).toBe('THB')
  })

  it('통화 이름', () => {
    expect(cur('유로')).toContain('EUR')
  })

  it('여러 나라 통화는 한 번만 나온다', () => {
    const all = cur('')
    expect(all.filter((c) => c === 'USD')).toHaveLength(1)
    expect(all.filter((c) => c === 'EUR')).toHaveLength(1)
  })
})

describe('그룹 묶음', () => {
  it('대그룹 > 소그룹 순서로 묶이고 빠지는 나라가 없다', () => {
    const sections = groupOptions(getCountryOptions())
    expect(sections.map((s) => s.group_name)).toEqual(['아시아', '유럽', '미주', '대양주', '중동·아프리카'])
    const total = sections.flatMap((s) => s.subgroups.flatMap((sub) => sub.items)).length
    expect(total).toBe(249)
  })
})
