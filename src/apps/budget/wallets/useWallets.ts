import { useQuery } from '@tanstack/react-query'
import { useRepo } from '@/core/data'
import { listWallets } from './walletService'

export const walletsQueryKey = ['budget', 'wallets'] as const

/** 내 지갑 목록 (표시 순서대로) */
export function useWallets() {
  const repo = useRepo()
  return useQuery({ queryKey: walletsQueryKey, queryFn: () => listWallets(repo) })
}
