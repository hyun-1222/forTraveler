/**
 * ISO 3166-1 alpha-2 전체 국가·지역(249개)과 그 나라에서 쓰는 통화(ISO 4217).
 *
 * - currencies 의 첫 번째가 "현지통화" 기본값이다. 여행자가 실제로 많이 쓰는 통화를
 *   함께 적은 곳도 있다(캄보디아 USD 등).
 * - 남극(AQ)처럼 통화가 없는 곳은 빈 배열.
 * - 한글·영문 이름은 names.ts 에서 Intl.DisplayNames 로 만든다.
 * - 그룹 배정은 groups.ts 한 파일에서 관리한다.
 */
export const COUNTRY_CURRENCIES: Readonly<Record<string, readonly string[]>> = {
  AD: ['EUR'], AE: ['AED'], AF: ['AFN'], AG: ['XCD'], AI: ['XCD'], AL: ['ALL'], AM: ['AMD'],
  AO: ['AOA'], AQ: [], AR: ['ARS'], AS: ['USD'], AT: ['EUR'], AU: ['AUD'], AW: ['AWG'],
  AX: ['EUR'], AZ: ['AZN'],
  BA: ['BAM'], BB: ['BBD'], BD: ['BDT'], BE: ['EUR'], BF: ['XOF'], BG: ['EUR'], BH: ['BHD'],
  BI: ['BIF'], BJ: ['XOF'], BL: ['EUR'], BM: ['BMD'], BN: ['BND'], BO: ['BOB'], BQ: ['USD'],
  BR: ['BRL'], BS: ['BSD'], BT: ['BTN', 'INR'], BV: ['NOK'], BW: ['BWP'], BY: ['BYN'], BZ: ['BZD'],
  CA: ['CAD'], CC: ['AUD'], CD: ['CDF'], CF: ['XAF'], CG: ['XAF'], CH: ['CHF'], CI: ['XOF'],
  CK: ['NZD'], CL: ['CLP'], CM: ['XAF'], CN: ['CNY'], CO: ['COP'], CR: ['CRC'], CU: ['CUP'],
  CV: ['CVE'], CW: ['XCG'], CX: ['AUD'], CY: ['EUR'], CZ: ['CZK'],
  DE: ['EUR'], DJ: ['DJF'], DK: ['DKK'], DM: ['XCD'], DO: ['DOP'], DZ: ['DZD'],
  EC: ['USD'], EE: ['EUR'], EG: ['EGP'], EH: ['MAD'], ER: ['ERN'], ES: ['EUR'], ET: ['ETB'],
  FI: ['EUR'], FJ: ['FJD'], FK: ['FKP'], FM: ['USD'], FO: ['DKK'], FR: ['EUR'],
  GA: ['XAF'], GB: ['GBP'], GD: ['XCD'], GE: ['GEL'], GF: ['EUR'], GG: ['GBP'], GH: ['GHS'],
  GI: ['GIP'], GL: ['DKK'], GM: ['GMD'], GN: ['GNF'], GP: ['EUR'], GQ: ['XAF'], GR: ['EUR'],
  GS: ['GBP'], GT: ['GTQ'], GU: ['USD'], GW: ['XOF'], GY: ['GYD'],
  HK: ['HKD'], HM: ['AUD'], HN: ['HNL'], HR: ['EUR'], HT: ['HTG'], HU: ['HUF'],
  ID: ['IDR'], IE: ['EUR'], IL: ['ILS'], IM: ['GBP'], IN: ['INR'], IO: ['USD'], IQ: ['IQD'],
  IR: ['IRR'], IS: ['ISK'], IT: ['EUR'],
  JE: ['GBP'], JM: ['JMD'], JO: ['JOD'], JP: ['JPY'],
  KE: ['KES'], KG: ['KGS'], KH: ['KHR', 'USD'], KI: ['AUD'], KM: ['KMF'], KN: ['XCD'], KP: ['KPW'],
  KR: ['KRW'], KW: ['KWD'], KY: ['KYD'], KZ: ['KZT'],
  LA: ['LAK'], LB: ['LBP'], LC: ['XCD'], LI: ['CHF'], LK: ['LKR'], LR: ['LRD'], LS: ['LSL', 'ZAR'],
  LT: ['EUR'], LU: ['EUR'], LV: ['EUR'], LY: ['LYD'],
  MA: ['MAD'], MC: ['EUR'], MD: ['MDL'], ME: ['EUR'], MF: ['EUR'], MG: ['MGA'], MH: ['USD'],
  MK: ['MKD'], ML: ['XOF'], MM: ['MMK'], MN: ['MNT'], MO: ['MOP', 'HKD'], MP: ['USD'], MQ: ['EUR'],
  MR: ['MRU'], MS: ['XCD'], MT: ['EUR'], MU: ['MUR'], MV: ['MVR', 'USD'], MW: ['MWK'], MX: ['MXN'],
  MY: ['MYR'], MZ: ['MZN'],
  NA: ['NAD', 'ZAR'], NC: ['XPF'], NE: ['XOF'], NF: ['AUD'], NG: ['NGN'], NI: ['NIO'], NL: ['EUR'],
  NO: ['NOK'], NP: ['NPR'], NR: ['AUD'], NU: ['NZD'], NZ: ['NZD'],
  OM: ['OMR'],
  PA: ['USD', 'PAB'], PE: ['PEN'], PF: ['XPF'], PG: ['PGK'], PH: ['PHP'], PK: ['PKR'], PL: ['PLN'],
  PM: ['EUR'], PN: ['NZD'], PR: ['USD'], PS: ['ILS'], PT: ['EUR'], PW: ['USD'], PY: ['PYG'],
  QA: ['QAR'],
  RE: ['EUR'], RO: ['RON'], RS: ['RSD'], RU: ['RUB'], RW: ['RWF'],
  SA: ['SAR'], SB: ['SBD'], SC: ['SCR'], SD: ['SDG'], SE: ['SEK'], SG: ['SGD'], SH: ['SHP'],
  SI: ['EUR'], SJ: ['NOK'], SK: ['EUR'], SL: ['SLE'], SM: ['EUR'], SN: ['XOF'], SO: ['SOS'],
  SR: ['SRD'], SS: ['SSP'], ST: ['STN'], SV: ['USD'], SX: ['XCG'], SY: ['SYP'], SZ: ['SZL', 'ZAR'],
  TC: ['USD'], TD: ['XAF'], TF: ['EUR'], TG: ['XOF'], TH: ['THB'], TJ: ['TJS'], TK: ['NZD'],
  TL: ['USD'], TM: ['TMT'], TN: ['TND'], TO: ['TOP'], TR: ['TRY'], TT: ['TTD'], TV: ['AUD'],
  TW: ['TWD'], TZ: ['TZS'],
  UA: ['UAH'], UG: ['UGX'], UM: ['USD'], US: ['USD'], UY: ['UYU'], UZ: ['UZS'],
  VA: ['EUR'], VC: ['XCD'], VE: ['VES'], VG: ['USD'], VI: ['USD'], VN: ['VND'], VU: ['VUV'],
  WF: ['XPF'], WS: ['WST'],
  YE: ['YER'], YT: ['EUR'],
  ZA: ['ZAR'], ZM: ['ZMW'], ZW: ['ZWG', 'USD'],
}

/** 전체 국가 코드 (알파벳 순) */
export const COUNTRY_CODES: readonly string[] = Object.keys(COUNTRY_CURRENCIES).sort()

export function isCountryCode(code: string): boolean {
  return Object.hasOwn(COUNTRY_CURRENCIES, code)
}

/** 그 나라의 통화 목록. 첫 번째가 현지통화 기본값. */
export function currenciesOfCountry(country_code: string): readonly string[] {
  return COUNTRY_CURRENCIES[country_code] ?? []
}
