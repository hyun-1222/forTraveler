import { COUNTRY_CODES, currenciesOfCountry } from './countries'
import { CURRENCIES } from './currencies'
import { flagEmoji } from './flag'
import { countryDisplayOrder, groupOfCountry, GEO_GROUPS, type CountryGroupInfo } from './groups'
import {
  COUNTRY_ALIASES,
  countryNameEn,
  countryNameKo,
  currencyNameEn,
  currencyNameKo,
  currencyRegionLabel,
} from './names'

export interface CountryOption {
  country_code: string
  name_ko: string
  name_en: string
  flag: string
  /** 표기: '🇯🇵 일본' */
  label: string
  currencies: readonly string[]
  group: CountryGroupInfo
}

export interface CurrencyOption {
  currency: string
  flag: string
  /** 대표 지역 이름: '일본', '유럽연합' */
  region_label: string
  /** 통화 이름: '일본 엔화' */
  name_ko: string
  name_en: string
  /** 표기: '🇯🇵 일본 · JPY' */
  label: string
  country_codes: readonly string[]
  group: CountryGroupInfo
  /** 그룹 안 정렬 순서 */
  order: number
}

const UNGROUPED: CountryGroupInfo = {
  group_key: 'etc',
  group_name: '기타',
  subgroup_key: 'etc',
  subgroup_name: '기타',
}

export function countryLabel(country_code: string): string {
  return `${flagEmoji(country_code)} ${countryNameKo(country_code)}`
}

export function currencyLabel(currency: string): string {
  const info = CURRENCIES.get(currency)
  const flag = flagEmoji(info?.flag_code ?? '')
  return `${flag} ${currencyRegionLabel(currency)} · ${currency}`
}

let countryOptionsCache: CountryOption[] | null = null
let currencyOptionsCache: CurrencyOption[] | null = null

/** 전체 국가 선택지 (그룹 표시 순서대로 정렬) */
export function getCountryOptions(): readonly CountryOption[] {
  countryOptionsCache ??= COUNTRY_CODES.map((country_code) => ({
    country_code,
    name_ko: countryNameKo(country_code),
    name_en: countryNameEn(country_code),
    flag: flagEmoji(country_code),
    label: countryLabel(country_code),
    currencies: currenciesOfCountry(country_code),
    group: groupOfCountry(country_code) ?? UNGROUPED,
  })).sort((a, b) => countryDisplayOrder(a.country_code) - countryDisplayOrder(b.country_code))
  return countryOptionsCache
}

/** 전체 통화 선택지 (대표 국가의 그룹 표시 순서대로 정렬) */
export function getCurrencyOptions(): readonly CurrencyOption[] {
  currencyOptionsCache ??= [...CURRENCIES.values()]
    .map((info) => ({
      currency: info.currency,
      flag: flagEmoji(info.flag_code),
      region_label: currencyRegionLabel(info.currency),
      name_ko: currencyNameKo(info.currency),
      name_en: currencyNameEn(info.currency),
      label: currencyLabel(info.currency),
      country_codes: info.country_codes,
      group: groupOfCountry(info.group_country_code) ?? UNGROUPED,
      order: countryDisplayOrder(info.group_country_code),
    }))
    .sort((a, b) => a.order - b.order || a.currency.localeCompare(b.currency))
  return currencyOptionsCache
}

/** 검색어 정규화: 소문자, 공백·가운뎃점 제거 */
export function normalizeQuery(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[\s·.\-()]/g, '')
}

/**
 * 이름·코드 부분 일치 점수. 점수가 낮을수록 위에 보인다. 맞지 않으면 null.
 * 10: 이름이나 코드가 검색어로 시작, 20: 이름에 포함
 * (정확한 코드 일치는 호출하는 쪽에서 0~2점으로 먼저 처리한다)
 */
function scoreFields(q: string, codes: string[], names: string[]): number | null {
  const normalizedNames = names.map(normalizeQuery)
  if (normalizedNames.some((n) => n.startsWith(q))) return 10
  if (codes.some((c) => c.startsWith(q))) return 10
  if (normalizedNames.some((n) => n.includes(q))) return 20
  return null
}

function rank<T>(items: readonly T[], query: string, score: (item: T, q: string) => number | null): T[] {
  const q = normalizeQuery(query)
  if (!q) return [...items]
  return items
    .map((item, index) => ({ item, index, s: score(item, q) }))
    .filter((x): x is { item: T; index: number; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s || a.index - b.index)
    .map((x) => x.item)
}

/** 국가 검색: 한글 이름, 영문 이름, 국가 코드(JP), 통화 코드(JPY), 별칭 */
export function searchCountries(query: string, options: readonly CountryOption[] = getCountryOptions()): CountryOption[] {
  return rank(options, query, (o, q) => {
    const code = o.country_code.toLowerCase()
    const currencies = o.currencies.map((c) => c.toLowerCase())
    // 국가 코드 정확히 일치
    if (code === q) return 0
    // 통화 코드 정확히 일치: 그 통화의 대표 나라(USD → 미국) > 주 통화로 쓰는 나라 > 함께 쓰는 나라
    const curIndex = currencies.indexOf(q)
    if (curIndex >= 0) {
      if (CURRENCIES.get(o.currencies[curIndex]!)?.flag_code === o.country_code) return 0
      return curIndex === 0 ? 1 : 2
    }
    return scoreFields(q, [code, ...currencies], [o.name_ko, o.name_en, ...(COUNTRY_ALIASES[o.country_code] ?? [])])
  })
}

/** 통화 검색: 통화 코드, 통화 이름, 대표 지역 이름, 그 통화를 쓰는 모든 나라의 한글·영문 이름 */
export function searchCurrencies(query: string, options: readonly CurrencyOption[] = getCurrencyOptions()): CurrencyOption[] {
  return rank(options, query, (o, q) =>
    o.currency.toLowerCase() === q
      ? 0
      : scoreFields(
      q,
      [o.currency.toLowerCase()],
      [
        o.region_label,
        o.name_ko,
        o.name_en,
        ...o.country_codes.flatMap((c) => [countryNameKo(c), countryNameEn(c), ...(COUNTRY_ALIASES[c] ?? [])]),
      ],
    ),
  )
}

export interface OptionSection<T> {
  group_key: string
  group_name: string
  subgroups: { subgroup_key: string; subgroup_name: string; items: T[] }[]
}

/** 선택지를 대그룹 > 소그룹으로 묶는다 (GEO_GROUPS 순서). */
export function groupOptions<T extends { group: CountryGroupInfo }>(items: readonly T[]): OptionSection<T>[] {
  const sections: OptionSection<T>[] = [...GEO_GROUPS, { group_key: UNGROUPED.group_key, group_name: UNGROUPED.group_name, subgroups: [{ subgroup_key: UNGROUPED.subgroup_key, subgroup_name: UNGROUPED.subgroup_name, country_codes: [] }] }].map((g) => ({
    group_key: g.group_key,
    group_name: g.group_name,
    subgroups: g.subgroups.map((s) => ({ subgroup_key: s.subgroup_key, subgroup_name: s.subgroup_name, items: [] as T[] })),
  }))
  for (const item of items) {
    const section = sections.find((s) => s.group_key === item.group.group_key)
    section?.subgroups.find((s) => s.subgroup_key === item.group.subgroup_key)?.items.push(item)
  }
  return sections
    .map((s) => ({ ...s, subgroups: s.subgroups.filter((sub) => sub.items.length > 0) }))
    .filter((s) => s.subgroups.length > 0)
}
