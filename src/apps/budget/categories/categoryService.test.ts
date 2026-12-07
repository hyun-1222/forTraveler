import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { ensureBudgetDefaults } from '../defaults'
import { BudgetRuleError } from '../shared/errors'
import { testRepo } from '../shared/testRepo'
import { buildCategoryTree, MAX_CATEGORY_GROUPS } from './categoryRules'
import { addCategoryGroup, addSubcategory, deleteCategory, listCategories, updateCategory } from './categoryService'

async function setup() {
  const repo = testRepo()
  await ensureBudgetDefaults(repo)
  const tree = buildCategoryTree(await listCategories(repo))
  const byName = (name: string) => tree.find((g) => g.group.category_name === name)!.group
  return { repo, byName }
}

describe('지출 카테고리', () => {
  it('대그룹은 10개까지: 기본 8개 + 2개 추가, 11번째는 거부', async () => {
    const { repo } = await setup()
    await addCategoryGroup(repo, { category_name: '카페', icon: 'cafe' })
    await addCategoryGroup(repo, { category_name: '선물', icon: 'gift' })
    await expect(addCategoryGroup(repo, { category_name: '통신', icon: 'phone' })).rejects.toThrow(
      `대그룹은 최대 ${MAX_CATEGORY_GROUPS}개`,
    )
    expect(buildCategoryTree(await listCategories(repo))).toHaveLength(10)
  })

  it('대그룹을 지우면 자리가 다시 생긴다', async () => {
    const { repo } = await setup()
    await addCategoryGroup(repo, { category_name: '카페', icon: 'cafe' })
    const gift = await addCategoryGroup(repo, { category_name: '선물', icon: 'gift' })
    await deleteCategory(repo, gift.category_id)
    await expect(addCategoryGroup(repo, { category_name: '통신', icon: 'phone' })).resolves.toBeTruthy()
  })

  it('기본 카테고리는 수정·삭제할 수 없다', async () => {
    const { repo, byName } = await setup()
    const lodging = byName('숙소')
    await expect(deleteCategory(repo, lodging.category_id)).rejects.toThrow(BudgetRuleError)
    await expect(updateCategory(repo, lodging, { category_name: '호텔' })).rejects.toThrow('기본 카테고리는 바꿀 수 없어요')
    expect(buildCategoryTree(await listCategories(repo))).toHaveLength(8)
  })

  it('소그룹은 기본·추가 대그룹 모두에 추가하고, 소그룹 아래에는 만들 수 없다', async () => {
    const { repo, byName } = await setup()
    const ramen = await addSubcategory(repo, byName('식비').category_id, '라멘')
    const cafe = await addCategoryGroup(repo, { category_name: '카페', icon: 'cafe' })
    await addSubcategory(repo, cafe.category_id, '디저트')
    await expect(addSubcategory(repo, ramen.category_id, '돈코츠')).rejects.toThrow('대그룹 아래에만')

    const tree = buildCategoryTree(await listCategories(repo))
    expect(tree.find((g) => g.group.category_name === '식비')!.children.map((c) => c.category_name)).toEqual(['라멘'])
    expect(tree.find((g) => g.group.category_name === '카페')!.children.map((c) => c.category_name)).toEqual(['디저트'])
  })

  it('같은 상위 아래 같은 이름은 거부', async () => {
    const { repo, byName } = await setup()
    await expect(addCategoryGroup(repo, { category_name: '숙소', icon: 'hotel' })).rejects.toThrow('이미 있어요')
    await addSubcategory(repo, byName('식비').category_id, '라멘')
    await expect(addSubcategory(repo, byName('식비').category_id, '라멘')).rejects.toThrow('이미 있어요')
    await expect(addSubcategory(repo, byName('쇼핑').category_id, '라멘')).resolves.toBeTruthy()
  })

  it('추가 카테고리는 수정·삭제할 수 있고, 지출이 있거나 소그룹이 남으면 삭제 거부', async () => {
    const { repo } = await setup()
    const cafe = await addCategoryGroup(repo, { category_name: '카페', icon: 'cafe' })
    const renamed = await updateCategory(repo, cafe, { category_name: '카페·디저트', icon: 'snack' })
    expect(renamed).toMatchObject({ category_name: '카페·디저트', icon: 'snack' })

    const sub = await addSubcategory(repo, cafe.category_id, '케이크')
    await expect(deleteCategory(repo, cafe.category_id)).rejects.toThrow('소그룹을 먼저')
    await expect(deleteCategory(repo, sub.category_id, { hasExpenses: async () => true })).rejects.toThrow('지출에 쓰인')
    await deleteCategory(repo, sub.category_id)
    await deleteCategory(repo, cafe.category_id)
    expect(buildCategoryTree(await listCategories(repo))).toHaveLength(8)
  })
})
