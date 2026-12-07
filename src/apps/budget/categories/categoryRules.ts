import { z } from 'zod'
import { byOrder, charCount } from '../shared/order'
import { isCategoryIconName } from './icons'
import type { Category, CategoryGroup } from './types'

/** 지출 카테고리 규칙 (순수 함수). 화면과 서비스가 함께 쓴다. DB 트리거도 같은 규칙을 검사한다. */

/** 대그룹 최대 개수 (기본 8 + 사용자 추가 2) */
export const MAX_CATEGORY_GROUPS = 10
export const CATEGORY_NAME_MAX = 20

export const categoryNameField = z
  .string()
  .trim()
  .refine((v) => charCount(v) >= 1, { error: '이름을 입력해 주세요.' })
  .refine((v) => charCount(v) <= CATEGORY_NAME_MAX, { error: `이름은 ${CATEGORY_NAME_MAX}자 이하로 입력해 주세요.` })

export const categoryIconField = z
  .string({ error: '아이콘을 골라 주세요.' })
  .refine(isCategoryIconName, { error: '아이콘을 골라 주세요.' })

export const groupSchema = z.object({ category_name: categoryNameField, icon: categoryIconField })
export type GroupInput = z.input<typeof groupSchema>
export type GroupValues = z.output<typeof groupSchema>

export const subcategorySchema = z.object({ category_name: categoryNameField })
export type SubcategoryValues = z.output<typeof subcategorySchema>

/** 대그룹 → 소그룹 묶음, 각각 표시 순서대로. 상위가 없는(지워진) 소그룹은 빠진다 */
export function buildCategoryTree(rows: readonly Category[]): CategoryGroup[] {
  const groups = rows.filter((r) => r.parent_category_id === null).sort(byOrder)
  return groups.map((group) => ({
    group,
    children: rows.filter((r) => r.parent_category_id === group.category_id).sort(byOrder),
  }))
}

/** 대그룹을 더 만들 수 없으면 사유, 만들 수 있으면 null */
export function groupAddBlocker(groupCount: number): string | null {
  return groupCount >= MAX_CATEGORY_GROUPS ? `대그룹은 최대 ${MAX_CATEGORY_GROUPS}개까지 만들 수 있어요.` : null
}

/** 같은 상위 아래에 같은 이름이 있으면 사유 */
export function duplicateNameBlocker(
  siblings: readonly Pick<Category, 'category_id' | 'category_name'>[],
  name: string,
  selfId?: string,
): string | null {
  const target = name.trim()
  return siblings.some((c) => c.category_id !== selfId && c.category_name === target) ? `'${target}' 은(는) 이미 있어요.` : null
}

/** 수정할 수 없으면 사유 */
export function categoryEditBlocker(category: Pick<Category, 'is_default'>): string | null {
  return category.is_default ? '기본 카테고리는 바꿀 수 없어요.' : null
}

/** 삭제할 수 없으면 사유, 지울 수 있으면 null */
export function categoryDeleteBlocker(
  category: Pick<Category, 'is_default'>,
  state: { childCount: number; hasExpenses: boolean },
): string | null {
  if (category.is_default) return '기본 카테고리는 지울 수 없어요.'
  if (state.childCount > 0) return '소그룹이 있는 대그룹은 지울 수 없어요. 소그룹을 먼저 지워 주세요.'
  if (state.hasExpenses) return '지출에 쓰인 카테고리는 지울 수 없어요.'
  return null
}
