import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { currenciesOfCountry } from '@/core/i18n-geo'
import { Button, CountryPicker, CurrencyPicker, TextField } from '@/core/ui'
import { useAuth } from '../AuthContext'
import { guessCountryFromBrowser } from '../guessCountry'
import { signUpSchema, type SignUpFormInput, type SignUpFormValues } from '../schema'
import { authErrorMessage } from '../types'
import { AuthScreen, SubmitReason } from './AuthScreen'
import s from './auth.module.css'
import { firstErrorMessage } from './formErrors'

const FIELD_ORDER = ['email', 'password', 'password_confirm', 'nickname', 'country_code', 'base_currency'] as const

function defaultValues(): SignUpFormInput {
  const country = guessCountryFromBrowser()
  return {
    email: '',
    password: '',
    password_confirm: '',
    nickname: '',
    country_code: country ?? '',
    base_currency: country ? (currenciesOfCountry(country)[0] ?? '') : '',
  }
}

export default function SignupPage() {
  const { signUp } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<SignUpFormInput, unknown, SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: defaultValues(),
    mode: 'onTouched',
  })

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null)
    try {
      // 끝나면 로그인 상태가 되어 자동으로 홈으로 이동한다
      await signUp({
        email: values.email,
        password: values.password,
        profile: { nickname: values.nickname, country_code: values.country_code, base_currency: values.base_currency },
      })
    } catch (e) {
      setServerError(authErrorMessage(e))
    }
  })

  return (
    <AuthScreen title="가입하기" subtitle="여행 경비를 기록하려면 계정을 만들어 주세요.">
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <div className={s.fields}>
          <TextField
            label="아이디(이메일)"
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="name@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label="비밀번호"
            required
            type="password"
            autoComplete="new-password"
            hint="8자 이상"
            error={errors.password?.message}
            {...register('password')}
          />
          <TextField
            label="비밀번호 확인"
            required
            type="password"
            autoComplete="new-password"
            error={errors.password_confirm?.message}
            {...register('password_confirm')}
          />
          <TextField
            label="닉네임"
            required
            autoComplete="nickname"
            hint="1~20자"
            maxLength={40}
            error={errors.nickname?.message}
            {...register('nickname')}
          />
          <Controller
            control={control}
            name="country_code"
            render={({ field, fieldState }) => (
              <CountryPicker
                label="국가"
                required
                value={field.value || null}
                onChange={(code) => {
                  field.onChange(code)
                  // 국가를 고르면 기준통화를 그 나라 통화로 (직접 바꿀 수도 있다)
                  const currency = currenciesOfCountry(code)[0]
                  if (currency) setValue('base_currency', currency, { shouldValidate: true })
                  field.onBlur()
                }}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="base_currency"
            render={({ field, fieldState }) => (
              <CurrencyPicker
                label="기준통화"
                required
                value={field.value || null}
                onChange={(code) => {
                  field.onChange(code)
                  field.onBlur()
                }}
                error={fieldState.error?.message}
              />
            )}
          />
        </div>

        <div className={s.bottom}>
          <SubmitReason
            serverError={serverError}
            fieldError={submitCount > 0 ? firstErrorMessage(errors, FIELD_ORDER) : null}
          />
          <Button type="submit" block disabled={isSubmitting}>
            {isSubmitting ? '가입하는 중…' : '가입하기'}
          </Button>
          <div className={s.links}>
            <Link to="/login">이미 계정이 있어요</Link>
          </div>
        </div>
      </form>
    </AuthScreen>
  )
}
