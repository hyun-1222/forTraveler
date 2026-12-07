import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { Field } from './FieldLabel'
import s from './ui.module.css'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
}

/** 라벨이 붙은 입력칸. required 면 라벨 뒤에 빨간 * (React Hook Form 의 register 와 함께 쓸 수 있게 ref 전달) */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, required, id, className, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <Field label={label} htmlFor={inputId} required={required} hint={hint} error={error}>
      <input
        ref={ref}
        id={inputId}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        className={[s.input, error && s.inputError, className].filter(Boolean).join(' ')}
        {...rest}
      />
    </Field>
  )
})
