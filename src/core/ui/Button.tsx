import type { ButtonHTMLAttributes } from 'react'
import s from './ui.module.css'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'normal' | 'small'
  /** 가로 전체 폭 */
  block?: boolean
}

export function Button({ variant = 'primary', size = 'normal', block, className, type = 'button', ...rest }: ButtonProps) {
  const classes = [s.button, s[variant], size === 'small' && s.small, block && s.block, className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...rest} />
}
