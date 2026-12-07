import type { CommonColumns } from '@/core/data'

/** budget_categories 행 (PRD '데이터 모델' > budget_categories). parent_category_id 가 null 이면 대그룹 */
export interface Category extends CommonColumns {
  category_id: string
  parent_category_id: string | null
  category_name: string
  /** 아이콘 이름 (대그룹만, categories/icons.ts) */
  icon: string | null
  is_default: boolean
  sort_order: number
}

/** 화면용: 대그룹과 그 아래 소그룹 */
export interface CategoryGroup {
  group: Category
  children: Category[]
}
