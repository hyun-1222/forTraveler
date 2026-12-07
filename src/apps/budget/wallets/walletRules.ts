import { z } from 'zod'
import { charCount } from '../shared/order'
import type { Wallet, WalletType } from './types'

/** 지갑 규칙 (순수 함수). 화면과 서비스가 함께 쓴다. */

export const WALLET_NAME_MAX = 30

export const walletNameField = z
  .string()
  .trim()
  .refine((v) => charCount(v) >= 1, { error: '지갑 이름을 입력해 주세요.' })
  .refine((v) => charCount(v) <= WALLET_NAME_MAX, { error: `지갑 이름은 ${WALLET_NAME_MAX}자 이하로 입력해 주세요.` })

export const walletTypeField = z.enum(['cash', 'card', 'auto_exchange', 'fx_card'] as const satisfies readonly WalletType[], {
  error: '지갑 종류를 골라 주세요.',
})

export const addWalletSchema = z.object({ wallet_name: walletNameField, wallet_type: walletTypeField })
export type AddWalletInput = z.input<typeof addWalletSchema>
export type AddWalletValues = z.output<typeof addWalletSchema>

export const renameWalletSchema = z.object({ wallet_name: walletNameField })
export type RenameWalletValues = z.output<typeof renameWalletSchema>

/** 삭제할 수 없으면 사유, 지울 수 있으면 null */
export function walletDeleteBlocker(wallet: Pick<Wallet, 'is_default'>, linkedToTrip: boolean): string | null {
  if (wallet.is_default) return '기본 지갑은 지울 수 없어요. 이름만 바꿀 수 있어요.'
  if (linkedToTrip) return '여행에 연결된 지갑은 지울 수 없어요. 여행에서 먼저 빼 주세요.'
  return null
}
