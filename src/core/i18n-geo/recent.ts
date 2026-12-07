/**
 * 선택기의 '최근 사용' 목록. 브라우저 localStorage 에만 둔다(사용자 데이터가 아닌 화면 편의 정보).
 */
export type RecentKind = 'country' | 'currency'

const MAX_RECENT = 5
const keyOf = (kind: RecentKind) => `fortraveler.recent.${kind}`

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function getRecent(kind: RecentKind): string[] {
  const raw = storage()?.getItem(keyOf(kind))
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string').slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

export function pushRecent(kind: RecentKind, codes: readonly string[]): void {
  const s = storage()
  if (!s || codes.length === 0) return
  const next = [...codes, ...getRecent(kind).filter((c) => !codes.includes(c))].slice(0, MAX_RECENT)
  s.setItem(keyOf(kind), JSON.stringify(next))
}
