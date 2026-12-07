import type { ReactNode } from 'react'
import { useAuth } from '../AuthContext'
import s from './auth.module.css'

/** 로그인 전 화면들의 공통 틀 (탭바 없음). 로컬 모드면 체험용 안내를 보여준다. */
export function AuthScreen({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode }) {
  const { auth } = useAuth()
  return (
    <div className={s.screen}>
      <header className={s.header}>
        <p className={s.brand}>forTraveler</p>
        <h1 className={s.title}>{title}</h1>
        {subtitle && <p className={s.subtitle}>{subtitle}</p>}
      </header>
      {auth.mode === 'local' && (
        <p className={s.localNotice} role="note">
          로컬 모드: 이 브라우저에만 저장되는 개발·체험용 계정이에요. 다른 기기에서는 로그인할 수 없어요.
        </p>
      )}
      {children}
    </div>
  )
}

/** 폼 아래 버튼 옆에 보여줄 사유: 서버 오류가 있으면 그것, 없으면 첫 번째 입력 오류 */
export function SubmitReason({ serverError, fieldError }: { serverError?: string | null; fieldError?: string | null }) {
  const text = serverError ?? fieldError
  if (!text) return null
  return (
    <p className={s.reason} role="alert">
      {text}
    </p>
  )
}
