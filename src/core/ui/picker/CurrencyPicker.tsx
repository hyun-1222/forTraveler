import { useMemo } from 'react'
import { getCurrencyOptions, searchCurrencies, type CurrencyOption } from '@/core/i18n-geo'
import { OptionPicker, type DistributiveOmit, type OptionPickerProps, type PickerItem } from './OptionPicker'

const toItem = (o: CurrencyOption): PickerItem => ({
  key: o.currency,
  label: o.label,
  meta: o.name_ko !== o.currency ? o.name_ko : undefined,
  group: o.group,
})

export type CurrencyPickerProps = DistributiveOmit<OptionPickerProps, 'items' | 'search' | 'recentKind'> & {
  /** 이 통화들만 보여준다 (예: 여행의 사용통화). 없으면 전체 */
  allowed?: readonly string[]
}

/** 통화 선택기. 표기 '🇯🇵 일본 · JPY', 여러 나라 통화는 대표 국기 하나(USD 미국, EUR 유럽연합) */
export function CurrencyPicker({ allowed, ...props }: CurrencyPickerProps) {
  const options = useMemo(() => {
    const all = getCurrencyOptions()
    return allowed ? all.filter((o) => allowed.includes(o.currency)) : all
  }, [allowed])
  const items = useMemo(() => options.map(toItem), [options])
  return (
    <OptionPicker
      sheetTitle="통화 선택"
      searchPlaceholder="통화 코드, 나라 이름…"
      {...props}
      items={items}
      search={(q) => searchCurrencies(q, options).map(toItem)}
      recentKind="currency"
    />
  )
}
