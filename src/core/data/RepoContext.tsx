import { createContext, useContext, type ReactNode } from 'react'
import type { Repository } from './repository'

const RepoContext = createContext<Repository | null>(null)

export function RepoProvider({ repo, children }: { repo: Repository; children: ReactNode }) {
  return <RepoContext.Provider value={repo}>{children}</RepoContext.Provider>
}

/** 화면·훅에서 저장소를 얻는다. 구현체가 무엇인지는 몰라도 된다. */
// eslint-disable-next-line react-refresh/only-export-components
export function useRepo(): Repository {
  const repo = useContext(RepoContext)
  if (!repo) throw new Error('RepoProvider 안에서만 useRepo 를 쓸 수 있습니다.')
  return repo
}
