import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import {
  BottomSheet,
  Button,
  ChevronDownIcon,
  ChevronRightIcon,
  ConfirmSheet,
  EmptyState,
  Field,
  Notice,
  Page,
  PlusIcon,
  SheetActions,
  SheetForm,
  SubmitReason,
  TextField,
} from '@/core/ui'
import { budgetErrorMessage } from '../shared/errors'
import s from '../shared/list.module.css'
import { useBudgetMutation } from '../shared/useBudgetMutation'
import {
  CATEGORY_NAME_MAX,
  groupAddBlocker,
  groupSchema,
  MAX_CATEGORY_GROUPS,
  subcategorySchema,
  type GroupInput,
  type GroupValues,
  type SubcategoryValues,
} from './categoryRules'
import { addCategoryGroup, addSubcategory, deleteCategory, updateCategory } from './categoryService'
import { CATEGORY_ICON_NAMES, CATEGORY_ICONS, categoryIconEmoji } from './icons'
import type { Category } from './types'
import { categoriesQueryKey, useCategoryTree } from './useCategories'

type Sheet =
  | { kind: 'addGroup' }
  | { kind: 'editGroup'; category: Category }
  | { kind: 'addSub'; parent: Category }
  | { kind: 'editSub'; category: Category }
  | { kind: 'delete'; category: Category }
  | null

/** 설정 > 지출 카테고리: 대그룹(아이콘+이름)과 소그룹 */
export default function CategoriesPage() {
  const { data: tree = [], isPending, error } = useCategoryTree()
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [sheet, setSheet] = useState<Sheet>(null)
  const remove = useBudgetMutation((repo, id: string) => deleteCategory(repo, id), categoriesQueryKey)

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const close = () => {
    setSheet(null)
    remove.reset()
  }
  const addBlocker = groupAddBlocker(tree.length)

  return (
    <Page
      title="지출 카테고리"
      backTo="/settings"
      bottom={
        <div className={s.bottomStack}>
          {!isPending && <SubmitReason>{addBlocker}</SubmitReason>}
          <Button block disabled={isPending || !!addBlocker} onClick={() => setSheet({ kind: 'addGroup' })}>
            대그룹 추가 ({tree.length}/{MAX_CATEGORY_GROUPS})
          </Button>
        </div>
      }
    >
      <Notice>
        대그룹을 누르면 소그룹이 펼쳐져요. 기본 대그룹 8개는 바꾸거나 지울 수 없어요. 대그룹은 {MAX_CATEGORY_GROUPS}개까지, 소그룹은 모든 대그룹 아래에
        추가할 수 있어요.
      </Notice>

      {error ? (
        <EmptyState title="카테고리를 불러오지 못했어요">{budgetErrorMessage(error)}</EmptyState>
      ) : isPending ? null : (
        <ul className={s.list}>
          {tree.map(({ group, children }) => {
            const expanded = open.has(group.category_id)
            return (
              <li key={group.category_id}>
                <div className={s.row}>
                  <button
                    type="button"
                    className={s.rowMain}
                    aria-expanded={expanded}
                    onClick={() => toggle(group.category_id)}
                  >
                    <span className={s.emoji} aria-hidden="true">
                      {categoryIconEmoji(group.icon)}
                    </span>
                    <span className={s.rowText}>
                      <span className={s.name}>
                        {group.category_name}
                        {group.is_default && <span className={s.badge}>기본</span>}
                      </span>
                      <span className={s.sub}>{children.length ? `소그룹 ${children.length}개` : '소그룹 없음'}</span>
                    </span>
                  </button>
                  {!group.is_default && (
                    <Button
                      size="small"
                      variant="ghost"
                      className={s.editButton}
                      aria-label={`${group.category_name} 수정`}
                      onClick={() => setSheet({ kind: 'editGroup', category: group })}
                    >
                      수정
                    </Button>
                  )}
                  <span className={s.chevron} aria-hidden="true">
                    {expanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
                  </span>
                </div>

                {expanded && (
                  <ul className={s.children}>
                    {children.map((c) => (
                      <li key={c.category_id} className={s.row}>
                        <span className={s.rowMain}>
                          <span className={s.name}>{c.category_name}</span>
                        </span>
                        <Button
                          size="small"
                          variant="ghost"
                          className={s.editButton}
                          aria-label={`${c.category_name} 수정`}
                          onClick={() => setSheet({ kind: 'editSub', category: c })}
                        >
                          수정
                        </Button>
                      </li>
                    ))}
                    <li className={s.childActions}>
                      <Button size="small" variant="ghost" onClick={() => setSheet({ kind: 'addSub', parent: group })}>
                        <PlusIcon /> 소그룹 추가
                      </Button>
                    </li>
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <BottomSheet open={sheet?.kind === 'addGroup'} title="대그룹 추가" onClose={close}>
        {sheet?.kind === 'addGroup' && <GroupForm onDone={close} />}
      </BottomSheet>
      <BottomSheet open={sheet?.kind === 'editGroup'} title="대그룹 수정" onClose={close}>
        {sheet?.kind === 'editGroup' && (
          <GroupForm
            category={sheet.category}
            onDone={close}
            onDelete={() => setSheet({ kind: 'delete', category: sheet.category })}
          />
        )}
      </BottomSheet>
      <BottomSheet
        open={sheet?.kind === 'addSub'}
        title={sheet?.kind === 'addSub' ? `${sheet.parent.category_name} › 소그룹 추가` : ''}
        onClose={close}
        fit
      >
        {sheet?.kind === 'addSub' && <SubcategoryForm parent={sheet.parent} onDone={close} />}
      </BottomSheet>
      <BottomSheet open={sheet?.kind === 'editSub'} title="소그룹 수정" onClose={close} fit>
        {sheet?.kind === 'editSub' && (
          <SubcategoryForm
            category={sheet.category}
            onDone={close}
            onDelete={() => setSheet({ kind: 'delete', category: sheet.category })}
          />
        )}
      </BottomSheet>

      <ConfirmSheet
        open={sheet?.kind === 'delete'}
        title="카테고리 삭제"
        confirmLabel="삭제"
        danger
        busy={remove.isPending}
        error={remove.error ? budgetErrorMessage(remove.error) : null}
        onClose={close}
        onConfirm={() => sheet?.kind === 'delete' && remove.mutate(sheet.category.category_id, { onSuccess: close })}
      >
        <p>'{sheet?.kind === 'delete' ? sheet.category.category_name : ''}' 카테고리를 지울까요?</p>
      </ConfirmSheet>
    </Page>
  )
}

/** 대그룹 추가·수정: 이름* + 아이콘* */
function GroupForm({ category, onDone, onDelete }: { category?: Category; onDone: () => void; onDelete?: () => void }) {
  const save = useBudgetMutation(
    (repo, v: GroupValues) => (category ? updateCategory(repo, category, v) : addCategoryGroup(repo, v)),
    categoriesQueryKey,
  )
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, submitCount },
  } = useForm<GroupInput, unknown, GroupValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: { category_name: category?.category_name ?? '', icon: category?.icon ?? '' },
    mode: 'onTouched',
  })
  const reason = save.error
    ? budgetErrorMessage(save.error)
    : submitCount > 0
      ? (errors.category_name?.message ?? errors.icon?.message)
      : null

  return (
    <SheetForm onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: onDone }))}>
      <TextField
        label="이름"
        required
        placeholder="예: 카페"
        maxLength={CATEGORY_NAME_MAX * 2}
        error={errors.category_name?.message}
        {...register('category_name')}
      />
      <Controller
        control={control}
        name="icon"
        render={({ field, fieldState }) => (
          <Field label="아이콘" required error={fieldState.error?.message}>
            <div className={s.iconGrid}>
              {CATEGORY_ICON_NAMES.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={s.iconChoice}
                  aria-pressed={field.value === name}
                  aria-label={CATEGORY_ICONS[name].label}
                  title={CATEGORY_ICONS[name].label}
                  onClick={() => {
                    field.onChange(name)
                    field.onBlur()
                  }}
                >
                  {CATEGORY_ICONS[name].emoji}
                </button>
              ))}
            </div>
          </Field>
        )}
      />
      <SheetActions>
        <SubmitReason>{reason}</SubmitReason>
        <Button type="submit" block disabled={save.isPending}>
          {save.isPending ? '저장하는 중…' : category ? '저장' : '추가'}
        </Button>
      </SheetActions>
      {onDelete && (
        <div className={s.dangerZone}>
          <Button variant="danger" block onClick={onDelete}>
            대그룹 삭제
          </Button>
        </div>
      )}
    </SheetForm>
  )
}

/** 소그룹 추가(parent)·수정(category): 이름* */
function SubcategoryForm({
  parent,
  category,
  onDone,
  onDelete,
}: {
  parent?: Category
  category?: Category
  onDone: () => void
  onDelete?: () => void
}) {
  const save = useBudgetMutation(
    (repo, name: string) =>
      category ? updateCategory(repo, category, { category_name: name }) : addSubcategory(repo, parent!.category_id, name),
    categoriesQueryKey,
  )
  const {
    register,
    handleSubmit,
    formState: { errors, submitCount },
  } = useForm<SubcategoryValues>({
    resolver: zodResolver(subcategorySchema),
    defaultValues: { category_name: category?.category_name ?? '' },
    mode: 'onTouched',
  })
  const reason = save.error ? budgetErrorMessage(save.error) : submitCount > 0 ? errors.category_name?.message : null

  return (
    <SheetForm onSubmit={handleSubmit((v) => save.mutate(v.category_name, { onSuccess: onDone }))}>
      <TextField
        label="이름"
        required
        placeholder="예: 라멘"
        maxLength={CATEGORY_NAME_MAX * 2}
        error={errors.category_name?.message}
        {...register('category_name')}
      />
      <SheetActions>
        <SubmitReason>{reason}</SubmitReason>
        <Button type="submit" block disabled={save.isPending}>
          {save.isPending ? '저장하는 중…' : category ? '저장' : '추가'}
        </Button>
      </SheetActions>
      {onDelete && (
        <div className={s.dangerZone}>
          <Button variant="danger" block onClick={onDelete}>
            소그룹 삭제
          </Button>
        </div>
      )}
    </SheetForm>
  )
}
