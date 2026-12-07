import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createRepository, RepoProvider } from '@/core/data'
import { EmptyState, Page } from '@/core/ui'
import { Layout } from './Layout'
import { MODULES } from './modules'

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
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
])

export function App() {
  const [queryClient] = useState(() => new QueryClient())
  const [repo] = useState(createRepository)
  return (
    <RepoProvider repo={repo}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </RepoProvider>
  )
}
