import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AuthProvider, authRoutes, createAuthService, RequireAuth, userIdGetter } from '@/core/auth'
import { createRepository, RepoProvider } from '@/core/data'
import { EmptyState, Page } from '@/core/ui'
import { Layout } from './Layout'
import { MODULES, USER_CREATED_HOOKS } from './modules'

const router = createBrowserRouter([
  {
    path: '/',
    children: [
      // 로그인 전 화면 (탭 없음): /login, /signup, /forgot-password, /reset-password
      ...authRoutes,
      // 로그인 후 화면 (하단 탭)
      {
        element: (
          <RequireAuth>
            <Layout />
          </RequireAuth>
        ),
        children: [
          ...MODULES.flatMap((m) => m.routes),
          {
            path: '*',
            element: (
              <Page title="찾을 수 없음">
                <EmptyState title="없는 화면이에요">아래 탭에서 이동해 주세요.</EmptyState>
              </Page>
            ),
          },
        ],
      },
    ],
  },
])

/** 인증과 저장소를 한 번만 만든다. 저장소는 인증이 주는 사용자 ID 로 행을 구분한다. */
function createServices() {
  const auth = createAuthService()
  const repo = createRepository({ getUserId: userIdGetter(auth) })
  return { auth, repo }
}

export function App() {
  const [queryClient] = useState(() => new QueryClient())
  const [{ auth, repo }] = useState(createServices)
  return (
    <RepoProvider repo={repo}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider auth={auth} hooks={USER_CREATED_HOOKS}>
          <RouterProvider router={router} />
        </AuthProvider>
      </QueryClientProvider>
    </RepoProvider>
  )
}
