import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BottomSheet,
  Button,
  ConfirmSheet,
  EmptyState,
  Field,
  Notice,
  Page,
  SheetActions,
  SheetForm,
  SubmitReason,
  TextField,
} from '@/core/ui'
import { budgetErrorMessage } from '../shared/errors'
import s from '../shared/list.module.css'
import { useBudgetMutation } from '../shared/useBudgetMutation'
import { WALLET_TYPES, walletTypeLabel, type Wallet } from './types'
import { useWallets, walletsQueryKey } from './useWallets'
import {
  addWalletSchema,
  renameWalletSchema,
  WALLET_NAME_MAX,
  type AddWalletInput,
  type AddWalletValues,
  type RenameWalletValues,
} from './walletRules'
import { addWallet, deleteWallet, moveWallet, renameWallet } from './walletService'

type Sheet = { kind: 'add' } | { kind: 'edit'; wallet: Wallet } | { kind: 'delete'; wallet: Wallet } | null

/** 설정 > 내 지갑: 목록, 추가, 이름 수정, 순서 변경, 삭제 */
export default function MyWalletsPage() {
  const { data: wallets = [], isPending, error } = useWallets()
  const [sheet, setSheet] = useState<Sheet>(null)
  const [moveError, setMoveError] = useState<string | null>(null)
  const move = useBudgetMutation(
    (repo, a: { id: string; direction: 'up' | 'down' }) => moveWallet(repo, a.id, a.direction),
    walletsQueryKey,
  )
  const remove = useBudgetMutation((repo, id: string) => deleteWallet(repo, id), walletsQueryKey)

  const onMove = (id: string, direction: 'up' | 'down') => {
    setMoveError(null)
    move.mutate({ id, direction }, { onError: (e) => setMoveError(budgetErrorMessage(e)) })
  }

  const close = () => {
    setSheet(null)
    remove.reset()
  }

  return (
    <Page
      title="내 지갑"
      backTo="/settings"
      bottom={
        <Button block onClick={() => setSheet({ kind: 'add' })}>
          지갑 추가
        </Button>
      }
    >
      <Notice>
        자주 쓰는 결제수단을 등록해 두고, 여행마다 골라 써요. ↑↓ 버튼으로 순서를 바꿔요. 기본 지갑 2개는 이름만 바꿀 수
        있어요.
      </Notice>

      {error ? (
        <EmptyState title="지갑을 불러오지 못했어요">{budgetErrorMessage(error)}</EmptyState>
      ) : isPending ? null : wallets.length === 0 ? (
        <EmptyState title="지갑이 없어요">아래 '지갑 추가'로 만들어 주세요.</EmptyState>
      ) : (
        <ul className={s.list}>
          {wallets.map((w, i) => (
            <li key={w.wallet_id} className={s.row}>
              <button type="button" className={s.rowMain} onClick={() => setSheet({ kind: 'edit', wallet: w })}>
                <span className={s.rowText}>
                  <span className={s.name}>
                    {w.wallet_name}
                    {w.is_default && <span className={s.badge}>기본</span>}
                  </span>
                  <span className={s.sub}>{walletTypeLabel(w.wallet_type)}</span>
                </span>
              </button>
              <button
                type="button"
                className={s.iconButton}
                aria-label={`${w.wallet_name} 위로`}
                disabled={i === 0 || move.isPending}
                onClick={() => onMove(w.wallet_id, 'up')}
              >
                <ArrowUpIcon />
              </button>
              <button
                type="button"
                className={s.iconButton}
                aria-label={`${w.wallet_name} 아래로`}
                disabled={i === wallets.length - 1 || move.isPending}
                onClick={() => onMove(w.wallet_id, 'down')}
              >
                <ArrowDownIcon />
              </button>
              <Button
                size="small"
                variant="ghost"
                className={s.editButton}
                aria-label={`${w.wallet_name} 수정`}
                onClick={() => setSheet({ kind: 'edit', wallet: w })}
              >
                수정
              </Button>
            </li>
          ))}
        </ul>
      )}
      <SubmitReason>{moveError}</SubmitReason>

      <BottomSheet open={sheet?.kind === 'add'} title="지갑 추가" onClose={close}>
        {sheet?.kind === 'add' && <AddWalletForm onDone={close} />}
      </BottomSheet>

      <BottomSheet open={sheet?.kind === 'edit'} title="지갑 수정" onClose={close} fit>
        {sheet?.kind === 'edit' && (
          <EditWalletForm
            wallet={sheet.wallet}
            onDone={close}
            onDelete={() => setSheet({ kind: 'delete', wallet: sheet.wallet })}
          />
        )}
      </BottomSheet>

      <ConfirmSheet
        open={sheet?.kind === 'delete'}
        title="지갑 삭제"
        confirmLabel="삭제"
        danger
        busy={remove.isPending}
        error={remove.error ? budgetErrorMessage(remove.error) : null}
        onClose={close}
        onConfirm={() => sheet?.kind === 'delete' && remove.mutate(sheet.wallet.wallet_id, { onSuccess: close })}
      >
        <p>'{sheet?.kind === 'delete' ? sheet.wallet.wallet_name : ''}' 지갑을 지울까요?</p>
      </ConfirmSheet>
    </Page>
  )
}

function AddWalletForm({ onDone }: { onDone: () => void }) {
  const add = useBudgetMutation(addWallet, walletsQueryKey)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, submitCount },
  } = useForm<AddWalletInput, unknown, AddWalletValues>({
    resolver: zodResolver(addWalletSchema),
    defaultValues: { wallet_name: '', wallet_type: undefined },
    mode: 'onTouched',
  })
  const walletType = useWatch({ control, name: 'wallet_type' })
  const selectedType = WALLET_TYPES.find((t) => t.value === walletType)
  const reason =
    add.error ? budgetErrorMessage(add.error) : submitCount > 0 ? (errors.wallet_type?.message ?? errors.wallet_name?.message) : null

  return (
    <SheetForm onSubmit={handleSubmit((v) => add.mutate(v, { onSuccess: onDone }))}>
      {/* 종류를 먼저 고르면 이름 칸에 그 종류의 예시를 보여준다 */}
      <Field label="종류" required error={errors.wallet_type?.message}>
        <div className={s.choices} role="radiogroup" aria-label="지갑 종류">
          {WALLET_TYPES.map((t) => (
            <label key={t.value} className={s.choice}>
              <input type="radio" value={t.value} {...register('wallet_type')} />
              <span className={s.rowText}>
                <span className={s.name}>{t.label}</span>
                <span className={s.sub}>
                  {t.example} · {t.balance}
                </span>
              </span>
            </label>
          ))}
        </div>
      </Field>
      <TextField
        label="이름"
        required
        placeholder={selectedType ? `예: ${selectedType.nameExample}` : '종류를 먼저 골라 주세요'}
        hint={selectedType ? `${selectedType.label}은(는) 보통 '${selectedType.nameExample}'처럼 카드·서비스 이름을 적어요.` : undefined}
        maxLength={WALLET_NAME_MAX * 2}
        error={errors.wallet_name?.message}
        {...register('wallet_name')}
      />
      <SheetActions>
        <SubmitReason>{reason}</SubmitReason>
        <Button type="submit" block disabled={add.isPending}>
          {add.isPending ? '저장하는 중…' : '추가'}
        </Button>
      </SheetActions>
    </SheetForm>
  )
}

function EditWalletForm({ wallet, onDone, onDelete }: { wallet: Wallet; onDone: () => void; onDelete: () => void }) {
  const rename = useBudgetMutation(
    (repo, name: string) => renameWallet(repo, wallet, name),
    walletsQueryKey,
  )
  const {
    register,
    handleSubmit,
    formState: { errors, submitCount },
  } = useForm<RenameWalletValues>({
    resolver: zodResolver(renameWalletSchema),
    defaultValues: { wallet_name: wallet.wallet_name },
    mode: 'onTouched',
  })
  const reason = rename.error ? budgetErrorMessage(rename.error) : submitCount > 0 ? errors.wallet_name?.message : null

  return (
    <SheetForm onSubmit={handleSubmit((v) => rename.mutate(v.wallet_name, { onSuccess: onDone }))}>
      <TextField
        label="이름"
        required
        maxLength={WALLET_NAME_MAX * 2}
        error={errors.wallet_name?.message}
        {...register('wallet_name')}
      />
      <Field label="종류" hint="종류는 만든 뒤에 바꿀 수 없어요.">
        <span>{walletTypeLabel(wallet.wallet_type)}</span>
      </Field>
      <SheetActions>
        <SubmitReason>{reason}</SubmitReason>
        <Button type="submit" block disabled={rename.isPending}>
          {rename.isPending ? '저장하는 중…' : '저장'}
        </Button>
      </SheetActions>
      <div className={s.dangerZone}>
        {wallet.is_default ? (
          <p className={s.count}>기본 지갑은 지울 수 없어요.</p>
        ) : (
          <Button variant="danger" block onClick={onDelete}>
            지갑 삭제
          </Button>
        )}
      </div>
    </SheetForm>
  )
}
