import type { ReactNode } from 'react'
import s from './ui.module.css'

/** 입력 라벨. 필수 입력이면 라벨 뒤에 빨간 * */
export function FieldLabel({ htmlFor, required, children }: { htmlFor?: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className={s.label}>
      {children}
      {required && (
        <span className={s.required} aria-label="필수">
          *
        </span>
      )}
    </label>
  )
}

/** 라벨 + 입력 + 도움말/오류를 세로로 묶는 틀 */
export function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
}: {
  label: ReactNode
  htmlFor?: string
  required?: boolean
  hint?: ReactNode
  error?: ReactNode
  children: ReactNode
}) {
  return (
    <div className={s.field}>
      <FieldLabel htmlFor={htmlFor} required={required}>
        {label}
      </FieldLabel>
      {children}
      {error ? (
        <span className={s.error} role="alert">
          {error}
        </span>
      ) : (
        hint && <span className={s.hint}>{hint}</span>
      )}
    </div>
  )
}
