/** 국가 코드(ISO 3166-1 alpha-2)로 국기 이모지를 만든다. 'JP' → 🇯🇵, 'EU' → 🇪🇺 */
export function flagEmoji(country_code: string): string {
  const code = country_code.toUpperCase()
  if (!/^[A-Z]{2}$/.test(code)) return '🏳️'
  const A = 0x1f1e6
  return String.fromCodePoint(A + code.charCodeAt(0) - 65, A + code.charCodeAt(1) - 65)
}
