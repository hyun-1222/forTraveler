import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { Button, TextField } from '@/core/ui'
import { useAuth } from '../AuthContext'
import { newPasswordSchema, type NewPasswordValues } from '../schema'
import { authErrorMessage } from '../types'
import { AuthScreen, SubmitReason } from './AuthScreen'
import s from './auth.module.css'
import { firstErrorMessage } from './formErrors'

/**
 * 재설정 메일의 링크로 들어오는 화면. Supabase 가 링크의 토큰으로 임시 로그인시킨 상태에서 새 비밀번호를 정한다.
 */
export default function ResetPasswordPage() {
  const { auth, user, ready } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', password_confirm: '' },
  })

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError(null)
    try {
      await auth.updatePassword(password)
      navigate('/', { replace: true })
    } catch (e) {
      setServerError(authErrorMessage(e))
    }
  })

  if (ready && !user) {
    return (
      <AuthScreen title="링크가 만료됐어요" subtitle="재설정 링크는 한 번만, 짧은 시간 동안 쓸 수 있어요.">
        <div className={s.form}>
          <div className={s.links}>
            <Link to="/forgot-password">재설정 메일 다시 받기</Link>
          </div>
        </div>
      </AuthScreen>
    )
  }

  return (
    <AuthScreen title="새 비밀번호" subtitle={user ? `${user.email} 계정의 비밀번호를 바꿔요.` : undefined}>
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <div className={s.fields}>
          <TextField
            label="새 비밀번호"
            required
            type="password"
            autoComplete="new-password"
            hint="8자 이상"
            error={errors.password?.message}
            {...register('password')}
          />
          <TextField
            label="새 비밀번호 확인"
            required
            type="password"
            autoComplete="new-password"
            error={errors.password_confirm?.message}
            {...register('password_confirm')}
          />
        </div>
        <div className={s.bottom}>
          <SubmitReason
            serverError={serverError}
            fieldError={submitCount > 0 ? firstErrorMessage(errors, ['password', 'password_confirm']) : null}
          />
          <Button type="submit" block disabled={isSubmitting || !ready}>
            {isSubmitting ? '바꾸는 중…' : '비밀번호 바꾸기'}
          </Button>
        </div>
      </form>
    </AuthScreen>
  )
}
