import { useMemo } from 'react'
import { getCountryOptions, searchCountries, type CountryOption } from '@/core/i18n-geo'
import { OptionPicker, type DistributiveOmit, type OptionPickerProps, type PickerItem } from './OptionPicker'

const toItem = (o: CountryOption): PickerItem => ({
  key: o.country_code,
  label: o.label,
  meta: o.currencies[0],
  group: o.group,
})

export type CountryPickerProps = DistributiveOmit<OptionPickerProps, 'items' | 'search' | 'recentKind'>

/** 국가 선택기. 표기 '🇯🇵 일본', 한글·영문·국가코드·통화코드로 검색 */
export function CountryPicker(props: CountryPickerProps) {
  const options = getCountryOptions()
  const items = useMemo(() => options.map(toItem), [options])
  return (
    <OptionPicker
      sheetTitle="국가 선택"
      searchPlaceholder="국가 이름, JP, JPY…"
      {...props}
      items={items}
      search={(q) => searchCountries(q, options).map(toItem)}
      recentKind="country"
    />
  )
}
