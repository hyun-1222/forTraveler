import { useState } from 'react'
import { useAuth, useProfile } from '@/core/auth'
import { countryLabel, currencyLabel } from '@/core/i18n-geo'
import { formatMoney, formatRate, money } from '@/core/money'
import { Button, Card, Computed, CountryPicker, CurrencyPicker, Page, TextField } from '@/core/ui'

/**
 * 설정 화면. 프로필·내 지갑·카테고리·백업은 3단계에서 만든다.
 * 지금은 1단계 확인용 국가·통화 선택기를 임시로 두고, 맨 아래에 계정과 로그아웃을 둔다.
 */
export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const { data: profile } = useProfile()
  const [signingOut, setSigningOut] = useState(false)
  const [country, setCountry] = useState<string | null>(null)
  const [countries, setCountries] = useState<string[]>([])
  const [currency, setCurrency] = useState<string | null>(null)
  const [currencies, setCurrencies] = useState<string[]>([])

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
      <Card title="임시: 선택기 확인 (1단계)">
        <CountryPicker label="국가" required value={country} onChange={setCountry} />
        <CountryPicker label="방문국가 (여러 개)" required multiple value={countries} onChange={setCountries} />
        <CurrencyPicker label="기준통화" required value={currency} onChange={setCurrency} />
        <CurrencyPicker label="사용통화 (여러 개)" multiple value={currencies} onChange={setCurrencies} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--color-muted)' }}>
          선택값: {country ?? '-'} / [{countries.join(', ')}] / {currency ?? '-'} / [{currencies.join(', ')}]
        </p>
      </Card>

      <Card title="임시: 공통 표기 확인 (1단계)">
        <TextField label="금액" required inputMode="decimal" placeholder="0" />
        <div>
          ¥1,200 <Computed>{formatMoney(money('1200').times('10.33'), 'KRW')}</Computed>
        </div>
        <div>{formatRate(money('11'), 'JPY', 'KRW')}</div>
        <div>{formatRate(money('1400'), 'USD', 'KRW')}</div>
        <div>
          {formatMoney('1234.5', 'USD')} · {formatMoney('1234.5', 'JPY')} · {formatMoney('1.2345', 'KWD')}
        </div>
      </Card>

      <Card title="계정">
        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 12px', fontSize: 14 }}>
          <dt style={{ color: 'var(--color-muted)' }}>아이디</dt>
          <dd style={{ margin: 0 }}>{user?.email}</dd>
          <dt style={{ color: 'var(--color-muted)' }}>닉네임</dt>
          <dd style={{ margin: 0 }}>{profile?.nickname ?? '-'}</dd>
          <dt style={{ color: 'var(--color-muted)' }}>국적</dt>
          <dd style={{ margin: 0 }}>{profile ? countryLabel(profile.country_code) : '-'}</dd>
          <dt style={{ color: 'var(--color-muted)' }}>기준통화</dt>
          <dd style={{ margin: 0 }}>{profile ? currencyLabel(profile.base_currency) : '-'}</dd>
        </dl>
        <Button variant="danger" block onClick={handleSignOut} disabled={signingOut}>
          {signingOut ? '로그아웃하는 중…' : '로그아웃'}
        </Button>
      </Card>
    </Page>
  )
}
