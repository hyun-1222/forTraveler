import { z } from 'zod'
import { CURRENCY_CODES, isCountryCode } from '@/core/i18n-geo'

/** 가입·로그인 폼 검증 (Zod). 문구는 화면에 그대로 보인다. */

const emailField = z
  .string()
  .trim()
  .min(1, { error: '이메일을 입력해 주세요.' })
  .pipe(z.email({ error: '이메일 형식이 아니에요.' }))

const passwordField = z.string().min(8, { error: '비밀번호는 8자 이상이어야 해요.' })

/** 닉네임 글자 수는 이모지·한글 조합도 한 글자로 센다 */
const charCount = (s: string) => [...s].length

export const nicknameField = z
  .string()
  .trim()
  .refine((v) => charCount(v) >= 1, { error: '닉네임을 입력해 주세요.' })
  .refine((v) => charCount(v) <= 20, { error: '닉네임은 20자 이하로 입력해 주세요.' })

export const countryField = z
  .string({ error: '국가를 골라 주세요.' })
  .min(1, { error: '국가를 골라 주세요.' })
  .refine(isCountryCode, { error: '목록에 있는 국가를 골라 주세요.' })

export const currencyField = z
  .string({ error: '기준통화를 골라 주세요.' })
  .min(1, { error: '기준통화를 골라 주세요.' })
  .refine((v) => CURRENCY_CODES.includes(v), { error: '목록에 있는 통화를 골라 주세요.' })

export const signUpSchema = z
  .object({
    email: emailField,
    password: passwordField,
    password_confirm: z.string().min(1, { error: '비밀번호를 한 번 더 입력해 주세요.' }),
    nickname: nicknameField,
    country_code: countryField,
    base_currency: currencyField,
  })
  .refine((v) => v.password === v.password_confirm, {
    error: '비밀번호가 서로 달라요.',
    path: ['password_confirm'],
  })

export type SignUpFormInput = z.input<typeof signUpSchema>
export type SignUpFormValues = z.output<typeof signUpSchema>

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, { error: '비밀번호를 입력해 주세요.' }),
})
export type SignInFormValues = z.output<typeof signInSchema>

export const passwordResetRequestSchema = z.object({ email: emailField })
export type PasswordResetRequestValues = z.output<typeof passwordResetRequestSchema>

export const newPasswordSchema = z
  .object({
    password: passwordField,
    password_confirm: z.string().min(1, { error: '비밀번호를 한 번 더 입력해 주세요.' }),
  })
  .refine((v) => v.password === v.password_confirm, {
    error: '비밀번호가 서로 달라요.',
    path: ['password_confirm'],
  })
export type NewPasswordValues = z.output<typeof newPasswordSchema>

/** 설정 > 프로필 수정 (이메일은 읽기 전용이라 빠진다) */
export const profileSchema = z.object({
  nickname: nicknameField,
  country_code: countryField,
  base_currency: currencyField,
})
export type ProfileFormInput = z.input<typeof profileSchema>
export type ProfileFormValues = z.output<typeof profileSchema>
