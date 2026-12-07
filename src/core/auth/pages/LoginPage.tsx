import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button, TextField } from '@/core/ui'
import { useAuth } from '../AuthContext'
import { signInSchema, type SignInFormValues } from '../schema'
import { authErrorMessage } from '../types'
import { AuthScreen, SubmitReason } from './AuthScreen'
import s from './auth.module.css'
import { firstErrorMessage } from './formErrors'

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<SignInFormValues>({ resolver: zodResolver(signInSchema), defaultValues: { email: '', password: '' } })

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null)
    try {
      await signIn(values)
      navigate(from, { replace: true })
    } catch (e) {
      setServerError(authErrorMessage(e))
    }
  })

  return (
    <AuthScreen title="로그인" subtitle="여행 중 쓴 돈을 빠르게 기록하세요.">
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <div className={s.fields}>
          <TextField
            label="아이디(이메일)"
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label="비밀번호"
            required
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <div className={s.links}>
            <Link to="/forgot-password">비밀번호를 잊었어요</Link>
          </div>
        </div>

        <div className={s.bottom}>
          <SubmitReason
            serverError={serverError}
            fieldError={submitCount > 0 ? firstErrorMessage(errors, ['email', 'password']) : null}
          />
          <Button type="submit" block disabled={isSubmitting}>
            {isSubmitting ? '로그인하는 중…' : '로그인'}
          </Button>
          <div className={s.links}>
            <Link to="/signup">계정이 없나요? 가입하기</Link>
          </div>
        </div>
      </form>
    </AuthScreen>
  )
}
