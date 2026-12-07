import type { FormHTMLAttributes, ReactNode } from 'react'
import s from './ui.module.css'

/** 시트 안의 입력 폼 (여백·간격). 저장 버튼은 폼 맨 아래 SheetActions 에 둔다. */
export function SheetForm({ className, ...rest }: FormHTMLAttributes<HTMLFormElement>) {
  return <form noValidate className={[s.sheetForm, className].filter(Boolean).join(' ')} {...rest} />
}

/** 시트 footer: 사유 + 버튼 줄 */
export function SheetActions({ children }: { children: ReactNode }) {
  return <div className={s.sheetActions}>{children}</div>
}
