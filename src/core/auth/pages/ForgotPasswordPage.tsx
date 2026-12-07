import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { Button, TextField } from '@/core/ui'
import { useAuth } from '../AuthContext'
import { passwordResetRequestSchema, type PasswordResetRequestValues } from '../schema'
import { authErrorMessage } from '../types'
import { AuthScreen, SubmitReason } from './AuthScreen'
import s from './auth.module.css'

export default function ForgotPasswordPage() {
  const { auth } = useAuth()
  const isLocal = auth.mode === 'local'
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordResetRequestValues>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = handleSubmit(async ({ email }) => {
    setServerError(null)
    try {
      await auth.requestPasswordReset(email)
      setSentTo(email)
    } catch (e) {
      setServerError(authErrorMessage(e))
    }
  })

  return (
    <AuthScreen title="비밀번호 재설정" subtitle="가입한 이메일로 재설정 링크를 보내드려요.">
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <div className={s.fields}>
          {isLocal ? (
            <p className={s.reason}>로컬 모드에서는 메일을 보낼 수 없어요. 이 브라우저에서 새 계정으로 가입해 주세요.</p>
          ) : (
            <TextField
              label="아이디(이메일)"
              required
              type="email"
              inputMode="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
          )}
          {sentTo && (
            <p className={s.success} role="status">
              {sentTo} 로 메일을 보냈어요. 메일의 링크를 누르면 새 비밀번호를 정할 수 있어요.
            </p>
          )}
        </div>

        <div className={s.bottom}>
          <SubmitReason serverError={serverError} fieldError={errors.email?.message} />
          {!isLocal && (
            <Button type="submit" block disabled={isSubmitting}>
              {isSubmitting ? '보내는 중…' : sentTo ? '메일 다시 보내기' : '재설정 메일 보내기'}
            </Button>
          )}
          <div className={s.links}>
            <Link to="/login">로그인으로 돌아가기</Link>
          </div>
        </div>
      </form>
    </AuthScreen>
  )
}
