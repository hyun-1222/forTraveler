import type { ReactNode } from 'react'
import s from './ui.module.css'

/**
 * 화면 틀: 위에 제목, 가운데 내용, 아래쪽(엄지 영역)에 주요 버튼.
 */
export function Page({
  title,
  headerAction,
  bottom,
  children,
}: {
  title: ReactNode
  /** 제목 오른쪽 작은 버튼 */
  headerAction?: ReactNode
  /** 화면 아래쪽에 붙는 주요 버튼 영역 */
  bottom?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className={s.page}>
      <header className={s.pageHeader}>
        <h1 className={s.pageTitle}>{title}</h1>
        {headerAction}
      </header>
      <div className={s.pageBody}>{children}</div>
      {bottom && <div className={s.pageBottom}>{bottom}</div>}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={s.empty}>
      <p className={s.emptyTitle}>{title}</p>
      {children && <p className={s.emptyText}>{children}</p>}
      {action}
    </div>
  )
}

export function Card({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <section className={s.card}>
      {title && <h2 className={s.cardTitle}>{title}</h2>}
      {children}
    </section>
  )
}
