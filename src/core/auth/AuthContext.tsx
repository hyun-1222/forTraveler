/* eslint-disable react-refresh/only-export-components */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRepo } from '@/core/data'
import { ensureProfile, type Profile } from './profile'
import { signUpWithProfile, type UserCreatedHook } from './signup'
import type { AuthService, AuthUser, SignUpProfileInput } from './types'

interface AuthContextValue {
  auth: AuthService
  /** 로그인한 사용자. 로그인 전이면 null */
  user: AuthUser | null
  /** 저장된 세션 확인이 끝났는지 (끝나기 전에는 로그인 화면으로 보내지 않는다) */
  ready: boolean
  /** 비밀번호 재설정 링크로 들어온 상태 */
  recovering: boolean
  signUp(input: { email: string; password: string; profile: SignUpProfileInput }): Promise<{ user: AuthUser; profile: Profile }>
  signIn(input: { email: string; password: string }): Promise<AuthUser>
  signOut(): Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const profileQueryKey = (user_id: string) => ['profile', user_id] as const

export function AuthProvider({
  auth,
  hooks,
  children,
}: {
  auth: AuthService
  /** 가입 직후 호출할 모듈별 기본값 만들기 */
  hooks: readonly UserCreatedHook[]
  children: ReactNode
}) {
  const repo = useRepo()
  const queryClient = useQueryClient()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [ready, setReady] = useState(false)
  const [recovering, setRecovering] = useState(false)
  // 가입 흐름(계정 → 프로필 → 기본값)이 끝나기 전에는 로그인 상태를 화면에 알리지 않는다.
  // 그래야 프로필이 만들어지기 전에 홈으로 넘어가 프로필을 중복으로 만드는 일이 없다.
  const signingUp = useRef(false)

  useEffect(() => {
    let alive = true
    auth.getUser().then((u) => {
      if (!alive) return
      setUser(u)
      setReady(true)
    })
    const unsubscribe = auth.onChange((u, event) => {
      if (event === 'password_recovery') setRecovering(true)
      if (event === 'signed_out') setRecovering(false)
      if (signingUp.current) return
      setUser(u)
    })
    return () => {
      alive = false
      unsubscribe()
    }
  }, [auth])

  const signUp = useCallback<AuthContextValue['signUp']>(
    async (input) => {
      signingUp.current = true
      try {
        const result = await signUpWithProfile({ auth, repo, ...input, hooks })
        queryClient.setQueryData(profileQueryKey(result.user.user_id), result.profile)
        return result
      } finally {
        signingUp.current = false
        // 성공이든 실패든 실제 세션 상태를 반영 (계정만 만들어진 경우 프로필은 ensureProfile 이 복구)
        setUser(await auth.getUser())
      }
    },
    [auth, repo, hooks, queryClient],
  )

  const signIn = useCallback<AuthContextValue['signIn']>(async (input) => {
    const u = await auth.signIn(input)
    setUser(u)
    return u
  }, [auth])

  const signOut = useCallback(async () => {
    await auth.signOut()
    queryClient.clear()
    setUser(null)
    setRecovering(false)
  }, [auth, queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({ auth, user, ready, recovering, signUp, signIn, signOut }),
    [auth, user, ready, recovering, signUp, signIn, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('AuthProvider 안에서만 useAuth 를 쓸 수 있습니다.')
  return ctx
}

/** 로그인한 사용자의 프로필 (없으면 가입 정보로 복구) */
export function useProfile() {
  const { auth, user } = useAuth()
  const repo = useRepo()
  return useQuery({
    queryKey: profileQueryKey(user?.user_id ?? ''),
    queryFn: () => ensureProfile(repo, auth, user!),
    enabled: !!user,
  })
}
