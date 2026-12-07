import { useQuery } from '@tanstack/react-query'
import { useRepo } from '@/core/data'
import { buildCategoryTree } from './categoryRules'
import { listCategories } from './categoryService'

export const categoriesQueryKey = ['budget', 'categories'] as const

/** 지출 카테고리: 대그룹 → 소그룹 묶음 */
export function useCategoryTree() {
  const repo = useRepo()
  return useQuery({
    queryKey: categoriesQueryKey,
    queryFn: () => listCategories(repo),
    select: buildCategoryTree,
  })
}
