import type { Repository } from '@/core/data'
import { BudgetRuleError } from '../shared/errors'
import { nextSortOrder } from '../shared/order'
import {
  categoryDeleteBlocker,
  categoryEditBlocker,
  duplicateNameBlocker,
  groupAddBlocker,
  groupSchema,
  subcategorySchema,
  type GroupInput,
} from './categoryRules'
import type { Category } from './types'
import { categoryHasExpenses, type CategoryExpenseCheck } from './usage'

/** 지출 카테고리 쓰기·읽기. 화면 → 훅 → 이 함수 → Repository */

export function categoriesTable(repo: Repository) {
  return repo.table<'budget_categories', Category>('budget_categories')
}

export async function listCategories(repo: Repository): Promise<Category[]> {
  return categoriesTable(repo).list()
}

function fail(reason: string | null): void {
  if (reason) throw new BudgetRuleError(reason)
}

/** 대그룹 추가 (최대 10개) */
export async function addCategoryGroup(repo: Repository, input: GroupInput): Promise<Category> {
  const values = groupSchema.parse(input)
  const table = categoriesTable(repo)
  const groups = (await table.list()).filter((c) => c.parent_category_id === null)
  fail(groupAddBlocker(groups.length))
  fail(duplicateNameBlocker(groups, values.category_name))
  return table.create({
    ...values,
    parent_category_id: null,
    is_default: false,
    sort_order: nextSortOrder(groups),
  })
}

/** 소그룹 추가 (기본·추가 대그룹 모두 가능) */
export async function addSubcategory(repo: Repository, parent_category_id: string, category_name: string): Promise<Category> {
  const values = subcategorySchema.parse({ category_name })
  const table = categoriesTable(repo)
  const all = await table.list()
  const parent = all.find((c) => c.category_id === parent_category_id)
  if (!parent || parent.parent_category_id !== null) throw new BudgetRuleError('소그룹은 대그룹 아래에만 만들 수 있어요.')
  const siblings = all.filter((c) => c.parent_category_id === parent_category_id)
  fail(duplicateNameBlocker(siblings, values.category_name))
  return table.create({
    category_name: values.category_name,
    icon: null,
    parent_category_id,
    is_default: false,
    sort_order: nextSortOrder(siblings),
  })
}

/** 이름(대그룹은 아이콘도) 바꾸기. 기본 카테고리는 BudgetRuleError */
export async function updateCategory(
  repo: Repository,
  category: Pick<Category, 'category_id' | 'version'>,
  patch: { category_name: string; icon?: string },
): Promise<Category> {
  const table = categoriesTable(repo)
  const all = await table.list()
  const current = all.find((c) => c.category_id === category.category_id)
  if (!current) throw new BudgetRuleError('이미 지워졌거나 찾을 수 없는 카테고리예요.')
  fail(categoryEditBlocker(current))
  const isGroup = current.parent_category_id === null
  const values = isGroup
    ? groupSchema.parse({ category_name: patch.category_name, icon: patch.icon ?? current.icon })
    : subcategorySchema.parse({ category_name: patch.category_name })
  const siblings = all.filter((c) => c.parent_category_id === current.parent_category_id)
  fail(duplicateNameBlocker(siblings, values.category_name, current.category_id))
  return table.update(current.category_id, values, { expectedVersion: category.version })
}

/** 삭제 (소프트). 기본 카테고리, 소그룹이 남은 대그룹, 지출에 쓰인 카테고리는 BudgetRuleError */
export async function deleteCategory(
  repo: Repository,
  category_id: string,
  options: { hasExpenses?: CategoryExpenseCheck } = {},
): Promise<void> {
  const table = categoriesTable(repo)
  const all = await table.list()
  const category = all.find((c) => c.category_id === category_id)
  if (!category) throw new BudgetRuleError('이미 지워졌거나 찾을 수 없는 카테고리예요.')
  const childCount = all.filter((c) => c.parent_category_id === category_id).length
  const hasExpenses = category.is_default ? false : await (options.hasExpenses ?? categoryHasExpenses)(repo, category_id)
  fail(categoryDeleteBlocker(category, { childCount, hasExpenses }))
  await table.softDelete(category_id)
}
