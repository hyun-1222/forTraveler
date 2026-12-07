import { useCallback, useId, useMemo, useState, type ReactNode } from 'react'
import { getRecent, groupOptions, pushRecent, type CountryGroupInfo, type RecentKind } from '@/core/i18n-geo'
import { BottomSheet } from '../BottomSheet'
import { Button } from '../Button'
import { FieldLabel } from '../FieldLabel'
import { CheckIcon, ChevronDownIcon, CloseIcon, SearchIcon } from '../icons'
import s from './picker.module.css'

/** 선택기에 보여줄 한 항목 */
export interface PickerItem {
  key: string
  /** 목록·선택값 표기 ('🇯🇵 일본', '🇯🇵 일본 · JPY') */
  label: string
  /** 오른쪽 보조 글자 (통화 코드 등) */
  meta?: string
  group: CountryGroupInfo
}

export type PickerValueProps =
  | { multiple?: false; value: string | null; onChange: (value: string) => void }
  | { multiple: true; value: readonly string[]; onChange: (value: string[]) => void }

/** 유니온의 각 갈래에 Omit 을 따로 적용 (single/multiple 구분을 잃지 않게) */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

export type OptionPickerProps = PickerValueProps & {
  label: ReactNode
  required?: boolean
  placeholder?: string
  /** 시트 제목 (기본: label) */
  sheetTitle?: ReactNode
  searchPlaceholder?: string
  error?: ReactNode
  disabled?: boolean
  /** 전체 항목 (표시 순서대로) */
  items: readonly PickerItem[]
  /** 검색어에 맞는 항목 (관련도 순서) */
  search: (query: string) => readonly PickerItem[]
  recentKind: RecentKind
}

/**
 * 국가·통화 공용 선택기.
 * 입력칸을 누르면 시트가 열리고 '최근 사용' > 대그룹 > 소그룹 순으로 보여준다.
 * 검색어를 넣으면 묶음 없이 관련도 순서로 보여준다.
 */
export function OptionPicker(props: OptionPickerProps) {
  const { label, required, placeholder = '선택하세요', sheetTitle, searchPlaceholder = '검색', error, disabled, items, search, recentKind } = props
  const fieldId = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState<string[]>([])
  const [recent, setRecent] = useState<string[]>([])

  const selected: readonly string[] = props.multiple ? props.value : props.value ? [props.value] : []
  const byKey = useMemo(() => new Map(items.map((i) => [i.key, i])), [items])

  const openSheet = () => {
    if (disabled) return
    setQuery('')
    setDraft([...selected])
    setRecent(getRecent(recentKind).filter((k) => byKey.has(k)))
    setOpen(true)
  }
  const close = useCallback(() => setOpen(false), [])

  const choose = (key: string) => {
    if (props.multiple) {
      setDraft((d) => (d.includes(key) ? d.filter((k) => k !== key) : [...d, key]))
    } else {
      pushRecent(recentKind, [key])
      props.onChange(key)
      setOpen(false)
    }
  }

  const confirmMultiple = () => {
    if (!props.multiple) return
    pushRecent(recentKind, draft.filter((k) => !selected.includes(k)))
    props.onChange(draft)
    setOpen(false)
  }

  const removeChip = (key: string) => {
    if (props.multiple) props.onChange(props.value.filter((k) => k !== key))
  }

  const active = props.multiple ? draft : selected
  const results = query.trim() ? search(query) : null
  const sections = useMemo(() => groupOptions(items), [items])

  const renderRow = (item: PickerItem, keyPrefix = '') => {
    const isOn = active.includes(item.key)
    return (
      <li key={keyPrefix + item.key}>
        <button
          type="button"
          className={[s.row, isOn && s.rowOn].filter(Boolean).join(' ')}
          onClick={() => choose(item.key)}
          role={props.multiple ? 'checkbox' : 'option'}
          aria-checked={props.multiple ? isOn : undefined}
          aria-selected={props.multiple ? undefined : isOn}
        >
          <span className={s.rowLabel}>{item.label}</span>
          {item.meta && <span className={s.rowMeta}>{item.meta}</span>}
          <span className={s.check}>{isOn && <CheckIcon />}</span>
        </button>
      </li>
    )
  }

  const triggerText =
    selected.length === 0
      ? null
      : props.multiple
        ? `${selected.length}개 선택`
        : (byKey.get(selected[0]!)?.label ?? selected[0])

  return (
    <div className={s.field}>
      <FieldLabel htmlFor={fieldId} required={required}>
        {label}
      </FieldLabel>
      <button
        id={fieldId}
        type="button"
        className={[s.trigger, error && s.triggerError].filter(Boolean).join(' ')}
        onClick={openSheet}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-required={required || undefined}
      >
        <span className={triggerText ? s.triggerValue : s.placeholder}>{triggerText ?? placeholder}</span>
        <ChevronDownIcon />
      </button>

      {props.multiple && selected.length > 0 && (
        <ul className={s.chips}>
          {selected.map((key) => (
            <li key={key} className={s.chip}>
              <span>{byKey.get(key)?.label ?? key}</span>
              <button type="button" className={s.chipRemove} onClick={() => removeChip(key)} aria-label={`${byKey.get(key)?.label ?? key} 빼기`} disabled={disabled}>
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <span className={s.error} role="alert">
          {error}
        </span>
      )}

      <BottomSheet
        open={open}
        title={sheetTitle ?? label}
        onClose={close}
        footer={
          props.multiple ? (
            <Button block onClick={confirmMultiple}>
              선택 완료 ({draft.length})
            </Button>
          ) : undefined
        }
      >
        <div className={s.searchBox}>
          <SearchIcon />
          <input
            className={s.searchInput}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            autoFocus
            enterKeyHint="search"
            aria-label="검색"
          />
        </div>

        {results ? (
          results.length === 0 ? (
            <p className={s.noResult}>'{query}'에 맞는 항목이 없어요.</p>
          ) : (
            <ul className={s.list} role="listbox" aria-multiselectable={props.multiple || undefined}>
              {results.map((item) => renderRow(item))}
            </ul>
          )
        ) : (
          <>
            {recent.length > 0 && (
              <section>
                <h3 className={s.groupHeader}>최근 사용</h3>
                <ul className={s.list}>{recent.map((k) => renderRow(byKey.get(k)!, 'recent-'))}</ul>
              </section>
            )}
            {sections.map((section) => (
              <section key={section.group_key}>
                <h3 className={s.groupHeader}>{section.group_name}</h3>
                {section.subgroups.map((sub) => (
                  <div key={sub.subgroup_key}>
                    <h4 className={s.subgroupHeader}>{sub.subgroup_name}</h4>
                    <ul className={s.list}>{sub.items.map((item) => renderRow(item))}</ul>
                  </div>
                ))}
              </section>
            ))}
          </>
        )}
      </BottomSheet>
    </div>
  )
}
