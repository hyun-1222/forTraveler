import { currencyInfo } from './currencies'

/**
 * 국가·통화 이름. 기본은 Intl.DisplayNames(브라우저 내장)로 만들고,
 * 여행자에게 익숙한 표기만 덮어쓴다.
 */
const KO_NAME_OVERRIDES: Readonly<Record<string, string>> = {
  EU: '유럽연합',
  MP: '사이판(북마리아나 제도)',
  PS: '팔레스타인',
  UM: '미국령 군소 제도',
}

/** 검색용 별칭 (표기에는 쓰지 않음) */
export const COUNTRY_ALIASES: Readonly<Record<string, readonly string[]>> = {
  AE: ['두바이', '아부다비', 'UAE'],
  GB: ['잉글랜드', '스코틀랜드', 'UK', 'England'],
  US: ['USA', '하와이'],
  TR: ['터키', 'Turkey'],
  CZ: ['체코공화국', 'Czech'],
  MP: ['사이판', 'Saipan'],
  NL: ['홀란드', 'Holland'],
  CN: ['중국본토'],
  TW: ['타이완'],
  HK: ['홍콩'],
  MO: ['마카오'],
  VA: ['바티칸'],
  KR: ['한국', 'Korea'],
  KP: ['북한'],
}

function makeDisplayNames(locale: string, type: 'region' | 'currency'): Intl.DisplayNames | null {
  try {
    return new Intl.DisplayNames([locale], { type, fallback: 'code' })
  } catch {
    return null
  }
}

const regionKo = makeDisplayNames('ko', 'region')
const regionEn = makeDisplayNames('en', 'region')
const currencyKo = makeDisplayNames('ko', 'currency')
const currencyEn = makeDisplayNames('en', 'currency')

function safeOf(dn: Intl.DisplayNames | null, code: string): string {
  try {
    return dn?.of(code) ?? code
  } catch {
    return code
  }
}

export function countryNameKo(country_code: string): string {
  return KO_NAME_OVERRIDES[country_code] ?? safeOf(regionKo, country_code)
}

export function countryNameEn(country_code: string): string {
  return safeOf(regionEn, country_code)
}

/** 통화 이름 (예: 'JPY' → '일본 엔화') */
export function currencyNameKo(currency: string): string {
  return safeOf(currencyKo, currency)
}

export function currencyNameEn(currency: string): string {
  return safeOf(currencyEn, currency)
}

/** 통화 선택기에 보일 지역 이름 (예: 'USD' → '미국', 'EUR' → '유럽연합') */
export function currencyRegionLabel(currency: string): string {
  const info = currencyInfo(currency)
  if (!info) return currency
  return info.label ?? countryNameKo(info.flag_code)
}
