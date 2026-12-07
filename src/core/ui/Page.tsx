import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'
import s from './ui.module.css'

/**
 * 화면 틀: 위에 제목, 가운데 내용, 아래쪽(엄지 영역)에 주요 버튼.
 */
export function Page({
  title,
  backTo,
  headerAction,
  bottom,
  children,
}: {
  title: ReactNode
  /** 있으면 제목 왼쪽에 뒤로 가기 (하위 화면용) */
  backTo?: string
  /** 제목 오른쪽 작은 버튼 */
  headerAction?: ReactNode
  /** 화면 아래쪽에 붙는 주요 버튼 영역 */
  bottom?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className={s.page}>
      <header className={s.pageHeader}>
        <div className={s.pageTitleRow}>
          {backTo && (
            <Link to={backTo} className={s.back} aria-label="뒤로">
              <ChevronLeftIcon />
            </Link>
          )}
          <h1 className={s.pageTitle}>{title}</h1>
        </div>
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

/** 눌러서 이동하는 목록 (설정 메뉴 등) */
export function LinkList({ items }: { items: { to: string; label: ReactNode; description?: ReactNode }[] }) {
  return (
    <ul className={s.linkList}>
      {items.map((item) => (
        <li key={item.to}>
          <Link to={item.to} className={s.linkItem}>
            <span className={s.linkText}>
              <span>{item.label}</span>
              {item.description && <span className={s.linkDesc}>{item.description}</span>}
            </span>
            <ChevronRightIcon />
          </Link>
        </li>
      ))}
    </ul>
  )
}
