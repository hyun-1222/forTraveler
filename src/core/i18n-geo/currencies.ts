import { COUNTRY_CODES, COUNTRY_CURRENCIES } from './countries'

/**
 * ISO 4217 소수 자릿수(minor unit). 표에 없는 통화는 2자리.
 * 브라우저 Intl 값은 CLDR 기준이라 ISO 와 다른 경우가 있어 직접 관리한다.
 */
const MINOR_UNIT_EXCEPTIONS: Readonly<Record<string, number>> = {
  // 0자리
  BIF: 0, CLP: 0, DJF: 0, GNF: 0, ISK: 0, JPY: 0, KMF: 0, KRW: 0, PYG: 0,
  RWF: 0, UGX: 0, VND: 0, VUV: 0, XAF: 0, XOF: 0, XPF: 0,
  // 3자리
  BHD: 3, IQD: 3, JOD: 3, KWD: 3, LYD: 3, OMR: 3, TND: 3,
}

export function minorUnitsOf(currency: string): number {
  return MINOR_UNIT_EXCEPTIONS[currency] ?? 2
}

/**
 * 여러 나라가 쓰는 통화의 대표 국기(국가 코드)와 표기 이름.
 * 여기 없는 통화는 '통화 코드 앞 두 글자 = 그 통화를 쓰는 국가 코드'(USD → US)면 그 나라,
 * 아니면 그 통화를 쓰는 첫 번째 나라(알파벳 순)를 대표로 한다.
 * label 이 있으면 국가 이름 대신 그 이름을 보여준다.
 */
const REPRESENTATIVE_OVERRIDES: Readonly<
  Record<string, { flag_code: string; label?: string; group_country_code?: string }>
> = {
  // EU 는 국가 그룹에 없으므로 선택기에서는 서유럽 묶음에 보여준다
  EUR: { flag_code: 'EU', label: '유럽연합', group_country_code: 'FR' },
  XCD: { flag_code: 'AG', label: '동카리브' },
  XOF: { flag_code: 'SN', label: '서아프리카' },
  XAF: { flag_code: 'CM', label: '중앙아프리카' },
  XPF: { flag_code: 'PF', label: '프랑스령 태평양' },
  XCG: { flag_code: 'CW', label: '퀴라소·신트마르턴' },
}

export interface CurrencyInfo {
  currency: string
  /** 대표 국기용 국가 코드 (EUR 은 'EU') */
  flag_code: string
  /** 국가 이름 대신 쓸 표기 (없으면 flag_code 국가의 한글 이름) */
  label?: string
  /** 선택기에서 어느 국가 그룹에 묶을지 정하는 국가 코드 */
  group_country_code: string
  /** 이 통화를 쓰는 국가 코드 목록 */
  country_codes: readonly string[]
  minor_units: number
}

function buildCurrencies(): ReadonlyMap<string, CurrencyInfo> {
  const users = new Map<string, string[]>()
  for (const code of COUNTRY_CODES) {
    for (const cur of COUNTRY_CURRENCIES[code] ?? []) {
      const list = users.get(cur) ?? []
      list.push(code)
      users.set(cur, list)
    }
  }
  const result = new Map<string, CurrencyInfo>()
  for (const [currency, country_codes] of [...users.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const override = REPRESENTATIVE_OVERRIDES[currency]
    const prefix = currency.slice(0, 2)
    const flag_code = override?.flag_code ?? (country_codes.includes(prefix) ? prefix : country_codes[0]!)
    result.set(currency, {
      currency,
      flag_code,
      label: override?.label,
      group_country_code: override?.group_country_code ?? flag_code,
      country_codes,
      minor_units: minorUnitsOf(currency),
    })
  }
  return result
}

export const CURRENCIES: ReadonlyMap<string, CurrencyInfo> = buildCurrencies()

/** 전체 통화 코드 (알파벳 순) */
export const CURRENCY_CODES: readonly string[] = [...CURRENCIES.keys()]

export function currencyInfo(currency: string): CurrencyInfo | undefined {
  return CURRENCIES.get(currency)
}

/**
 * 환율 표기 단위. 1단위 값이 너무 작은 통화는 100단위로 보여준다(100 JPY = 1,100원).
 * 표시에만 쓰고 계산은 항상 1단위 기준이다.
 */
const RATE_UNIT_100 = new Set(['JPY', 'VND', 'IDR'])

export function rateUnitOf(currency: string): number {
  return RATE_UNIT_100.has(currency) ? 100 : 1
}
