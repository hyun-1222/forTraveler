import { describe, expect, it } from 'vitest'
import { moveOrderChanges, nextSortOrder } from './order'

const row = (id: string, sort_order: number, created_at = '2026-01-01') => ({ id, sort_order, created_at })
const idOf = (r: { id: string }) => r.id

describe('표시 순서', () => {
  it('맨 뒤 순서값', () => {
    expect(nextSortOrder([])).toBe(0)
    expect(nextSortOrder([row('a', 0), row('b', 5)])).toBe(6)
  })

  it('한 칸 옮기면 바뀐 두 행만 돌려준다', () => {
    const rows = [row('a', 0), row('b', 1), row('c', 2)]
    expect(moveOrderChanges(rows, idOf, 'c', 'up')).toEqual([
      { id: 'c', sort_order: 1 },
      { id: 'b', sort_order: 2 },
    ])
    expect(moveOrderChanges(rows, idOf, 'a', 'up')).toEqual([])
    expect(moveOrderChanges(rows, idOf, 'c', 'down')).toEqual([])
  })

  it('순서값이 겹쳐 있어도 위치대로 다시 매긴다', () => {
    const rows = [row('a', 0, '1'), row('b', 0, '2'), row('c', 0, '3')]
    const changes = moveOrderChanges(rows, idOf, 'c', 'up')
    expect(changes).toEqual([
      { id: 'c', sort_order: 1 },
      { id: 'b', sort_order: 2 },
    ])
  })
})
