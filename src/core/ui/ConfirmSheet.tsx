import type { ReactNode } from 'react'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'
import { SubmitReason } from './Notice'
import s from './ui.module.css'

/** 확인 시트 (삭제·전체 교체처럼 되돌리기 어려운 동작 전에). 브라우저 confirm 대신 쓴다. */
export function ConfirmSheet({
  open,
  title,
  children,
  confirmLabel,
  danger,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: ReactNode
  children?: ReactNode
  confirmLabel: string
  danger?: boolean
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <BottomSheet
      open={open}
      title={title}
      onClose={onClose}
      fit
      footer={
        <div className={s.sheetActions}>
          <SubmitReason>{error}</SubmitReason>
          <div className={s.buttonRow}>
            <Button variant="secondary" block onClick={onClose} disabled={busy}>
              취소
            </Button>
            <Button variant={danger ? 'danger' : 'primary'} block onClick={onConfirm} disabled={busy}>
              {busy ? '처리하는 중…' : confirmLabel}
            </Button>
          </div>
        </div>
      }
    >
      {children && <div className={s.sheetText}>{children}</div>}
    </BottomSheet>
  )
}
