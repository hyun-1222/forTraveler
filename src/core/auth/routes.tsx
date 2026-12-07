import type { RouteObject } from 'react-router'
import { PublicOnly } from './guards'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import SignupPage from './pages/SignupPage'

/** 로그인 전 화면 (하단 탭 없음). shell 이 탭 레이아웃 바깥에 등록한다. */
export const authRoutes: RouteObject[] = [
  {
    element: <PublicOnly />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  // 재설정 링크로 들어오면 임시 로그인 상태이므로 PublicOnly 밖에 둔다
  { path: 'reset-password', element: <ResetPasswordPage /> },
]
