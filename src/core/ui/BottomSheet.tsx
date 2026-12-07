import { useEffect, useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './icons'
import s from './sheet.module.css'

/**
 * 화면 아래에서 올라오는 시트 (선택기 등). Esc·배경 탭·닫기 버튼으로 닫힌다.
 */
export function BottomSheet({
  open,
  title,
  onClose,
  footer,
  fit,
  children,
}: {
  /** 내용 높이에 맞춘다 (짧은 입력 폼용). 기본은 화면 대부분을 덮는 높이 */
  fit?: boolean
  open: boolean
  title: ReactNode
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className={s.backdrop} onClick={onClose}>
      <div
        className={[s.sheet, fit && s.fit].filter(Boolean).join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <header className={s.header}>
          <h2 id={titleId} className={s.title}>
            {title}
          </h2>
          <button type="button" className={s.close} onClick={onClose} aria-label="닫기">
            <CloseIcon />
          </button>
        </header>
        <div className={s.body}>{children}</div>
        {footer && <footer className={s.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
