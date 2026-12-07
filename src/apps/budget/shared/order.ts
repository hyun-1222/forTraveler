/** 표시 순서가 있는 행 (budget_wallets, budget_categories) */
export interface Ordered {
  sort_order: number
  created_at: string
}

/** sort_order, 같으면 만든 순서 */
export function byOrder<T extends Ordered>(a: T, b: T): number {
  return a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)
}

/** 목록 맨 뒤에 붙일 sort_order */
export function nextSortOrder(rows: readonly Ordered[]): number {
  return rows.reduce((max, r) => Math.max(max, r.sort_order), -1) + 1
}

/**
 * 한 칸 위/아래로 옮길 때 바뀌어야 하는 sort_order 목록 (보통 2건).
 * 순서값이 겹쳐 있어도 맞도록, 옮긴 뒤 목록의 위치(0,1,2…)를 새 순서값으로 쓰고 바뀐 행만 돌려준다.
 */
export function moveOrderChanges<T extends Ordered>(
  rows: readonly T[],
  idOf: (row: T) => string,
  id: string,
  direction: 'up' | 'down',
): { id: string; sort_order: number }[] {
  const sorted = [...rows].sort(byOrder)
  const from = sorted.findIndex((r) => idOf(r) === id)
  const to = direction === 'up' ? from - 1 : from + 1
  if (from < 0 || to < 0 || to >= sorted.length) return []
  sorted.splice(to, 0, ...sorted.splice(from, 1))
  return sorted.flatMap((r, i) => (r.sort_order === i ? [] : [{ id: idOf(r), sort_order: i }]))
}

/** 글자 수 (이모지·한글 조합도 한 글자) */
export const charCount = (s: string) => [...s].length
