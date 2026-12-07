import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import {
  profileQueryKey,
  profileSchema,
  updateProfile,
  useAuth,
  useProfile,
  type Profile,
  type ProfileFormInput,
  type ProfileFormValues,
} from '@/core/auth'
import { ConflictError, useRepo } from '@/core/data'
import { countryLabel, currenciesOfCountry, currencyLabel } from '@/core/i18n-geo'
import { Button, ConfirmSheet, CountryPicker, CurrencyPicker, EmptyState, Notice, Page, SubmitReason, TextField } from '@/core/ui'
import s from './settings.module.css'

const FIELD_ORDER = ['nickname', 'country_code', 'base_currency'] as const

/** 설정 > 프로필: 아이디(읽기 전용), 국적, 기준통화, 닉네임 */
export default function ProfilePage() {
  const { user } = useAuth()
  const { data: profile, isPending } = useProfile()
  return (
    <Page title="프로필" backTo="/settings">
      {isPending ? null : profile ? (
        <ProfileForm profile={profile} email={user?.email ?? profile.email} />
      ) : (
        <EmptyState title="프로필을 찾을 수 없어요">로그아웃 후 다시 로그인해 주세요.</EmptyState>
      )}
    </Page>
  )
}

function ProfileForm({ profile, email }: { profile: Profile; email: string }) {
  const repo = useRepo()
  const queryClient = useQueryClient()
  const [saved, setSaved] = useState(false)
  /** 국적 변경 확인 대기: 확인하면 국적과 기준통화를 함께 바꾼다 */
  const [pendingCountry, setPendingCountry] = useState<{ country_code: string; currency: string } | null>(null)
  const save = useMutation({
    mutationFn: (values: ProfileFormValues) => updateProfile(repo, profile, values),
    onSuccess: (next) => {
      queryClient.setQueryData(profileQueryKey(next.user_id), next)
      // 저장한 값을 폼의 새 기준값으로 (다음 수정은 다시 '바뀜'부터)
      reset({ nickname: next.nickname, country_code: next.country_code, base_currency: next.base_currency })
      setSaved(true)
    },
  })
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors, submitCount, isDirty },
  } = useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nickname: profile.nickname,
      country_code: profile.country_code,
      base_currency: profile.base_currency,
    },
    mode: 'onTouched',
  })
  const baseCurrency = useWatch({ control, name: 'base_currency' })
  const currencyChanged = baseCurrency !== profile.base_currency

  const fieldError = submitCount > 0 ? FIELD_ORDER.map((k) => errors[k]?.message).find(Boolean) : null
  const serverError = save.error
    ? save.error instanceof ConflictError
      ? '그 사이 다른 곳에서 프로필이 바뀌었어요. 화면을 새로 보고 다시 시도해 주세요.'
      : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'
    : null

  return (
    <form
      className={s.form}
      noValidate
      onSubmit={handleSubmit((values) => {
        setSaved(false)
        save.mutate(values)
      })}
    >
      <TextField label="아이디(이메일)" value={email} readOnly disabled hint="아이디는 바꿀 수 없어요." />
      <TextField
        label="닉네임"
        required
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
            label="국적"
            required
            value={field.value || null}
            onChange={(code) => {
              field.onBlur()
              if (code === field.value) return
              // 국적을 고르면 기준통화를 그 나라 통화로 바꾼다. 자주 바꾸는 값이 아니라서 먼저 확인을 받는다.
              // 그 뒤에 기준통화를 직접 바꾸면 그 값이 유지된다.
              const currency = currenciesOfCountry(code)[0]
              if (currency && currency !== getValues('base_currency')) setPendingCountry({ country_code: code, currency })
              else field.onChange(code)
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
      <Notice>
        기준통화를 바꾸면 <strong>이후 새로 만드는 여행에만</strong> 적용돼요. 이미 만든 여행의 기준통화는 그대로예요.
        {currencyChanged && ` (${profile.base_currency} → ${baseCurrency})`}
      </Notice>

      <div className={s.bottom}>
        <SubmitReason>{serverError ?? fieldError}</SubmitReason>
        {saved && !isDirty && <p className={s.success}>저장했어요.</p>}
        <Button type="submit" block disabled={save.isPending || !isDirty}>
          {save.isPending ? '저장하는 중…' : '저장'}
        </Button>
      </div>

      <ConfirmSheet
        open={!!pendingCountry}
        title="국적 변경"
        confirmLabel="변경"
        onClose={() => setPendingCountry(null)}
        onConfirm={() => {
          if (!pendingCountry) return
          const opts = { shouldValidate: true, shouldDirty: true } as const
          setValue('country_code', pendingCountry.country_code, opts)
          setValue('base_currency', pendingCountry.currency, opts)
          setPendingCountry(null)
        }}
      >
        {pendingCountry && (
          <>
            <p>
              국적을 {countryLabel(pendingCountry.country_code)}(으)로 바꾸면 기준통화도{' '}
              <strong>{currencyLabel(pendingCountry.currency)}</strong>(으)로 바뀌어요.
            </p>
            <p className={s.text}>
              기준통화는 이후 새로 만드는 여행에만 적용돼요. 다른 기준통화를 쓰려면 바꾼 뒤 직접 고를 수 있어요. 저장을 눌러야
              반영돼요.
            </p>
          </>
        )}
      </ConfirmSheet>
    </form>
  )
}
