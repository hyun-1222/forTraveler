import type { ReactNode } from 'react'
import s from './ui.module.css'

/** 연한 파란 안내 상자 */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className={s.notice} role="note">
      {children}
    </p>
  )
}

/** 저장 버튼 옆에 보여줄 사유 (없으면 아무것도 그리지 않음) */
export function SubmitReason({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p className={s.reason} role="alert">
      {children}
    </p>
  )
}
