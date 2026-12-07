import { describe, expect, it } from 'vitest'
import { COUNTRY_CODES, COUNTRY_CURRENCIES } from './countries'
import { CURRENCIES, currencyInfo, minorUnitsOf } from './currencies'
import { GEO_GROUPS, groupOfCountry } from './groups'

describe('국가 데이터', () => {
  it('ISO 3166-1 alpha-2 전체 249개', () => {
    expect(COUNTRY_CODES).toHaveLength(249)
    for (const code of COUNTRY_CODES) expect(code).toMatch(/^[A-Z]{2}$/)
  })

  it('통화 코드는 3글자 대문자', () => {
    for (const list of Object.values(COUNTRY_CURRENCIES)) {
      for (const c of list) expect(c).toMatch(/^[A-Z]{3}$/)
    }
  })
})

describe('국가 그룹 배정', () => {
  const assigned = GEO_GROUPS.flatMap((g) => g.subgroups.flatMap((s) => s.country_codes))

  it('대그룹 5개, 소그룹 16개 (PRD 표)', () => {
    expect(GEO_GROUPS.map((g) => g.group_name)).toEqual(['아시아', '유럽', '미주', '대양주', '중동·아프리카'])
    expect(GEO_GROUPS.flatMap((g) => g.subgroups)).toHaveLength(16)
  })

  it('모든 국가가 어느 소그룹에든 배정되어 있다', () => {
    const missing = COUNTRY_CODES.filter((c) => !groupOfCountry(c))
    expect(missing).toEqual([])
  })

  it('한 국가는 한 소그룹에만 있다 (중복 없음)', () => {
    const duplicates = assigned.filter((c, i) => assigned.indexOf(c) !== i)
    expect(duplicates).toEqual([])
  })

  it('그룹 파일에 없는 코드(오타)가 없다', () => {
    const unknown = assigned.filter((c) => !COUNTRY_CODES.includes(c))
    expect(unknown).toEqual([])
  })

  it('PRD 표의 대표 국가가 지정한 소그룹에 있다', () => {
    expect(groupOfCountry('JP')?.subgroup_name).toBe('동북아시아')
    expect(groupOfCountry('VN')?.subgroup_name).toBe('동남아시아')
    expect(groupOfCountry('GE')?.subgroup_name).toBe('동유럽')
    expect(groupOfCountry('EE')?.subgroup_name).toBe('동유럽')
    expect(groupOfCountry('MP')?.subgroup_name).toBe('괌·사이판·남태평양')
    expect(groupOfCountry('TR')?.subgroup_name).toBe('중동')
    expect(groupOfCountry('ZA')?.group_name).toBe('중동·아프리카')
  })
})

describe('통화 데이터', () => {
  it('여러 나라가 쓰는 통화는 대표 국기 하나', () => {
    expect(currencyInfo('USD')?.flag_code).toBe('US')
    expect(currencyInfo('EUR')?.flag_code).toBe('EU')
    expect(currencyInfo('AUD')?.flag_code).toBe('AU')
    expect(currencyInfo('JPY')?.flag_code).toBe('JP')
  })

  it('모든 통화의 대표 국기가 정해지고, 그룹에 속한다', () => {
    for (const info of CURRENCIES.values()) {
      expect(info.flag_code).toMatch(/^[A-Z]{2}$/)
      expect(groupOfCountry(info.group_country_code)).toBeDefined()
    }
  })

  it('ISO 4217 소수 자릿수', () => {
    expect(minorUnitsOf('KRW')).toBe(0)
    expect(minorUnitsOf('JPY')).toBe(0)
    expect(minorUnitsOf('USD')).toBe(2)
    expect(minorUnitsOf('KWD')).toBe(3)
  })
})
