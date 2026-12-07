import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthContext'
import s from './pages/auth.module.css'

function Splash() {
  return <div className={s.splash}>불러오는 중…</div>
}

/** 로그인해야 볼 수 있는 화면. 로그인 전이면 로그인 화면으로 보내고, 로그인 후 원래 화면으로 돌아온다. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <Splash />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return children
}

/** 로그인 전에만 보는 화면 (로그인·가입·비밀번호 찾기). 이미 로그인했으면 홈으로 */
export function PublicOnly() {
  const { user, ready } = useAuth()
  if (!ready) return <Splash />
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}
