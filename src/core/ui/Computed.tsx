import type { ReactNode } from 'react'
import s from './ui.module.css'

/**
 * 계산값 표시: 회색 글자 + 괄호 + ≈. 예: (≈ 12,340원)
 * 사용자가 입력한 값은 일반 글자로, 앱이 계산한 값은 항상 이 컴포넌트로 보여준다.
 */
export function Computed({ children, bare }: { children: ReactNode; /** 괄호 없이 '≈ 값'만 */ bare?: boolean }) {
  return (
    <span className={s.computed} title="입력값이 아니라 계산한 값입니다">
      {bare ? <>≈ {children}</> : <>(≈ {children})</>}
    </span>
  )
}
