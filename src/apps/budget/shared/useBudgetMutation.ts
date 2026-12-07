import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useRepo, type Repository } from '@/core/data'

/** 쓰기 훅: 서비스 함수 1회 호출 → 끝나면 관련 목록을 다시 읽는다 */
export function useBudgetMutation<A, R>(fn: (repo: Repository, args: A) => Promise<R>, invalidate: QueryKey) {
  const repo = useRepo()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (args: A) => fn(repo, args),
    onSettled: () => queryClient.invalidateQueries({ queryKey: invalidate }),
  })
}
