import { useState } from 'react'
import { useAuth, useProfile } from '@/core/auth'
import { currencyLabel } from '@/core/i18n-geo'
import { Button, Card, LinkList, Page } from '@/core/ui'
import { getSettingsItems } from '../settingsItems'
import s from './settings.module.css'

/** 설정 탭: 프로필 / 내 지갑 / 지출 카테고리 / 백업 목록, 맨 아래 로그아웃 */
export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const { data: profile } = useProfile()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut() // 로그인 화면으로 자동 이동
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <Page title="설정">
      <Card>
        <div className={s.account}>
          <p className={s.accountName}>{profile?.nickname ?? '-'}</p>
          <p className={s.accountMeta}>{user?.email}</p>
          {profile && <p className={s.accountMeta}>기준통화 {currencyLabel(profile.base_currency)}</p>}
        </div>
      </Card>

      <LinkList items={getSettingsItems().map((item) => ({ to: item.path, label: item.label, description: item.description }))} />

      <Button variant="danger" block onClick={handleSignOut} disabled={signingOut}>
        {signingOut ? '로그아웃하는 중…' : '로그아웃'}
      </Button>
    </Page>
  )
}
