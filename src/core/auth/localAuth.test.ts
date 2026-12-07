import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import { LocalDatabase, LocalRepo, newId } from '@/core/data'
import { LocalAuth, memoryStore } from './local/LocalAuth'
import { getProfile } from './profile'
import { userIdGetter } from './service'
import { signUpWithProfile } from './signup'
import { AuthError } from './types'

const PROFILE = { nickname: '여행자', country_code: 'KR', base_currency: 'KRW' }

/** 테스트용: 메모리 저장소 + 빠른 해시 + 테스트마다 새 IndexedDB */
function setup(store = memoryStore()) {
  const auth = new LocalAuth({ store, iterations: 1000 })
  const repo = new LocalRepo({ getUserId: userIdGetter(auth), db: new LocalDatabase(`test-${newId()}`) })
  return { auth, repo, store }
}

describe('로컬 인증', () => {
  it('가입 → 로그아웃 → 로그인', async () => {
    const { auth } = setup()
    const signedUp = await auth.signUp({ email: 'A@Example.com ', password: 'abcd1234', profile: PROFILE })
    expect(signedUp.email).toBe('a@example.com')
    expect(await auth.getUser()).toEqual(signedUp)

    await auth.signOut()
    expect(await auth.getUser()).toBeNull()

    const signedIn = await auth.signIn({ email: 'a@example.com', password: 'abcd1234' })
    expect(signedIn).toEqual(signedUp)
    expect(await auth.getUser()).toEqual(signedUp)
  })

  it('로그인 상태는 저장소에 남아 새로 열어도 유지된다', async () => {
    const store = memoryStore()
    const { auth } = setup(store)
    const user = await auth.signUp({ email: 'a@example.com', password: 'abcd1234', profile: PROFILE })
    const reopened = new LocalAuth({ store, iterations: 1000 })
    expect(await reopened.getUser()).toEqual(user)
  })

  it('비밀번호가 틀리거나 없는 계정이면 invalid_credentials', async () => {
    const { auth } = setup()
    await auth.signUp({ email: 'a@example.com', password: 'abcd1234', profile: PROFILE })
    await auth.signOut()
    await expect(auth.signIn({ email: 'a@example.com', password: 'wrong-pass' })).rejects.toMatchObject({
      code: 'invalid_credentials',
    })
    await expect(auth.signIn({ email: 'b@example.com', password: 'abcd1234' })).rejects.toBeInstanceOf(AuthError)
    expect(await auth.getUser()).toBeNull()
  })

  it('같은 이메일(대소문자 무시)로 다시 가입하면 email_taken', async () => {
    const { auth } = setup()
    await auth.signUp({ email: 'a@example.com', password: 'abcd1234', profile: PROFILE })
    await expect(auth.signUp({ email: 'A@EXAMPLE.COM', password: 'abcd1234', profile: PROFILE })).rejects.toMatchObject({
      code: 'email_taken',
    })
  })

  it('비밀번호는 평문으로 저장하지 않는다', async () => {
    const { auth, store } = setup()
    await auth.signUp({ email: 'a@example.com', password: 'my-secret-pw', profile: PROFILE })
    expect(store.getItem('fortraveler.local_accounts')).not.toContain('my-secret-pw')
  })

  it('비밀번호 변경 후 새 비밀번호로만 로그인된다', async () => {
    const { auth } = setup()
    await auth.signUp({ email: 'a@example.com', password: 'abcd1234', profile: PROFILE })
    await auth.updatePassword('newpass99')
    await auth.signOut()
    await expect(auth.signIn({ email: 'a@example.com', password: 'abcd1234' })).rejects.toBeInstanceOf(AuthError)
    await expect(auth.signIn({ email: 'a@example.com', password: 'newpass99' })).resolves.toBeTruthy()
  })

  it('재설정 메일은 로컬 모드에서 지원하지 않는다', async () => {
    const { auth } = setup()
    await expect(auth.requestPasswordReset('a@example.com')).rejects.toMatchObject({ code: 'not_supported' })
  })
})

describe('가입 흐름 (계정 → 프로필 → 기본값 만들기)', () => {
  it('프로필이 저장되고 기본값 만들기가 한 번 불린다', async () => {
    const { auth, repo } = setup()
    const hook = vi.fn(async () => {})
    const { user, profile } = await signUpWithProfile({
      auth,
      repo,
      email: 'a@example.com',
      password: 'abcd1234',
      profile: PROFILE,
      hooks: [hook],
    })

    expect(profile).toMatchObject({ user_id: user.user_id, email: 'a@example.com', ...PROFILE, version: 1, deleted_at: null })
    expect(await getProfile(repo, user)).toEqual(profile)
    expect(hook).toHaveBeenCalledTimes(1)
    expect(hook).toHaveBeenCalledWith({ repo, user, profile })
  })

  it('다른 사용자의 프로필은 보이지 않는다', async () => {
    const store = memoryStore()
    const db = new LocalDatabase(`test-${newId()}`)
    const auth = new LocalAuth({ store, iterations: 1000 })
    const repo = new LocalRepo({ getUserId: userIdGetter(auth), db })

    const { user: first } = await signUpWithProfile({ auth, repo, email: 'a@example.com', password: 'abcd1234', profile: PROFILE, hooks: [] })
    await auth.signOut()
    await signUpWithProfile({ auth, repo, email: 'b@example.com', password: 'abcd1234', profile: { ...PROFILE, nickname: '둘째' }, hooks: [] })

    expect(await getProfile(repo, first)).toBeNull()
    expect(await repo.table('profiles').list()).toHaveLength(1)
  })

  it('로그인하지 않으면 저장소를 쓸 수 없다', async () => {
    const { repo } = setup()
    await expect(repo.table('profiles').list()).rejects.toMatchObject({ code: 'not_signed_in' })
  })
})
