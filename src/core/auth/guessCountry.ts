import { isCountryCode } from '@/core/i18n-geo'

/**
 * 가입 화면의 국가 기본값 추정. 외부 IP 조회는 하지 않고 브라우저 정보만 쓴다.
 * 1) 브라우저 주 언어(목록의 첫 번째)에 지역이 적혀 있으면 그 지역 (ko-KR → KR)
 * 2) 없으면 브라우저 시간대 (Asia/Seoul → KR)
 * 3) 그래도 모르면 주 언어로 추정 (ko → KR, ja → JP)
 * 4) 모르면 null (사용자가 직접 고른다)
 *
 * 주의: 두 번째 이후 언어는 보지 않는다. 한국어 Chrome 은 보통 ['ko', 'en-US', 'en'] 이라
 * 지역이 적힌 언어를 목록에서 찾으면 en-US → 미국이 잘못 고른다.
 */
export function guessCountry(input: { languages: readonly string[]; timeZone?: string | null }): string | null {
  const primary = input.languages[0]
  const explicit = primary ? regionOfLanguage(primary) : null
  if (explicit && isCountryCode(explicit)) return explicit

  const fromZone = input.timeZone ? TIME_ZONE_COUNTRY[input.timeZone] : undefined
  if (fromZone && isCountryCode(fromZone)) return fromZone

  const likely = primary ? likelyRegionOfLanguage(primary) : null
  if (likely && isCountryCode(likely)) return likely
  return null
}

/** 지금 브라우저 기준으로 추정 */
export function guessCountryFromBrowser(): string | null {
  const languages =
    typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]
  let timeZone: string | undefined
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    timeZone = undefined
  }
  return guessCountry({ languages, timeZone })
}

/** 'ko-KR' → 'KR', 'zh-Hant-TW' → 'TW', 'ko' → null (지역이 명시된 경우만) */
function regionOfLanguage(tag: string): string | null {
  try {
    return new Intl.Locale(tag).region ?? null
  } catch {
    const m = /^[a-z]{2,3}(?:[-_][A-Za-z]{4})?[-_]([A-Za-z]{2})\b/.exec(tag)
    return m?.[1]?.toUpperCase() ?? null
  }
}

/** 지역이 없는 언어의 대표 지역: 'ko' → 'KR', 'ja' → 'JP' */
function likelyRegionOfLanguage(tag: string): string | null {
  try {
    return new Intl.Locale(tag).maximize().region ?? null
  } catch {
    return null
  }
}

/** 주요 IANA 시간대 → 국가 코드 (언어로 알 수 없을 때만 쓰는 보조 표) */
const TIME_ZONE_COUNTRY: Readonly<Record<string, string>> = {
  // 아시아
  'Asia/Seoul': 'KR', 'Asia/Tokyo': 'JP', 'Asia/Shanghai': 'CN', 'Asia/Chongqing': 'CN', 'Asia/Urumqi': 'CN',
  'Asia/Taipei': 'TW', 'Asia/Hong_Kong': 'HK', 'Asia/Macau': 'MO', 'Asia/Ulaanbaatar': 'MN', 'Asia/Pyongyang': 'KP',
  'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN', 'Asia/Manila': 'PH', 'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY', 'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID', 'Asia/Jayapura': 'ID', 'Asia/Phnom_Penh': 'KH',
  'Asia/Vientiane': 'LA', 'Asia/Yangon': 'MM', 'Asia/Brunei': 'BN', 'Asia/Dili': 'TL',
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Kathmandu': 'NP', 'Asia/Colombo': 'LK', 'Indian/Maldives': 'MV',
  'Asia/Thimphu': 'BT', 'Asia/Dhaka': 'BD', 'Asia/Karachi': 'PK', 'Asia/Kabul': 'AF',
  'Asia/Almaty': 'KZ', 'Asia/Tashkent': 'UZ', 'Asia/Bishkek': 'KG', 'Asia/Dushanbe': 'TJ', 'Asia/Ashgabat': 'TM',
  // 중동
  'Asia/Dubai': 'AE', 'Asia/Qatar': 'QA', 'Asia/Riyadh': 'SA', 'Asia/Muscat': 'OM', 'Europe/Istanbul': 'TR',
  'Asia/Jerusalem': 'IL', 'Asia/Amman': 'JO', 'Asia/Bahrain': 'BH', 'Asia/Kuwait': 'KW', 'Asia/Beirut': 'LB',
  'Asia/Baghdad': 'IQ', 'Asia/Tehran': 'IR', 'Asia/Damascus': 'SY', 'Asia/Aden': 'YE',
  'Asia/Tbilisi': 'GE', 'Asia/Yerevan': 'AM', 'Asia/Baku': 'AZ',
  // 유럽
  'Europe/London': 'GB', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Zurich': 'CH', 'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE', 'Europe/Vienna': 'AT', 'Europe/Dublin': 'IE', 'Europe/Luxembourg': 'LU', 'Europe/Monaco': 'MC',
  'Europe/Rome': 'IT', 'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'Europe/Lisbon': 'PT', 'Europe/Athens': 'GR',
  'Europe/Zagreb': 'HR', 'Europe/Malta': 'MT', 'Asia/Nicosia': 'CY', 'Europe/Ljubljana': 'SI', 'Europe/Belgrade': 'RS',
  'Europe/Oslo': 'NO', 'Europe/Stockholm': 'SE', 'Europe/Helsinki': 'FI', 'Europe/Copenhagen': 'DK',
  'Atlantic/Reykjavik': 'IS', 'Europe/Prague': 'CZ', 'Europe/Warsaw': 'PL', 'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO', 'Europe/Tallinn': 'EE', 'Europe/Riga': 'LV', 'Europe/Vilnius': 'LT', 'Europe/Bratislava': 'SK',
  'Europe/Sofia': 'BG', 'Europe/Kyiv': 'UA', 'Europe/Kiev': 'UA', 'Europe/Minsk': 'BY', 'Europe/Chisinau': 'MD',
  'Europe/Moscow': 'RU',
  // 미주
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Phoenix': 'US',
  'America/Los_Angeles': 'US', 'America/Anchorage': 'US', 'Pacific/Honolulu': 'US',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA',
  'America/Halifax': 'CA', 'America/Mexico_City': 'MX', 'America/Cancun': 'MX', 'America/Havana': 'CU',
  'America/Costa_Rica': 'CR', 'America/Santo_Domingo': 'DO', 'America/Panama': 'PA', 'America/Puerto_Rico': 'PR',
  'America/Sao_Paulo': 'BR', 'America/Argentina/Buenos_Aires': 'AR', 'America/Lima': 'PE', 'America/Santiago': 'CL',
  'America/La_Paz': 'BO', 'America/Bogota': 'CO', 'America/Guayaquil': 'EC', 'America/Montevideo': 'UY',
  'America/Asuncion': 'PY', 'America/Caracas': 'VE',
  // 대양주
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU', 'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU', 'Australia/Darwin': 'AU', 'Australia/Hobart': 'AU', 'Pacific/Auckland': 'NZ',
  'Pacific/Guam': 'GU', 'Pacific/Saipan': 'MP', 'Pacific/Fiji': 'FJ', 'Pacific/Palau': 'PW', 'Pacific/Noumea': 'NC',
  'Pacific/Tahiti': 'PF', 'Pacific/Port_Moresby': 'PG',
  // 아프리카
  'Africa/Cairo': 'EG', 'Africa/Casablanca': 'MA', 'Africa/Tunis': 'TN', 'Africa/Algiers': 'DZ',
  'Africa/Johannesburg': 'ZA', 'Africa/Nairobi': 'KE', 'Africa/Dar_es_Salaam': 'TZ', 'Africa/Windhoek': 'NA',
  'Africa/Lagos': 'NG', 'Africa/Accra': 'GH', 'Africa/Addis_Ababa': 'ET', 'Indian/Mauritius': 'MU',
}
