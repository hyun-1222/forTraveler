import type { AppModule } from '@/core/module'
import { GearIcon } from '@/core/ui'
import BackupPage from './BackupPage'
import ProfilePage from './ProfilePage'
import SettingsPage from './SettingsPage'

/**
 * 설정 화면은 shell 이 조립한다: 프로필·백업은 shell 이, 내 지갑·지출 카테고리 같은 항목은
 * 각 모듈이 AppModule.settingsItems 로 등록한 것을 모아 보여준다.
 */
export const settingsModule: AppModule = {
  id: 'settings',
  tabs: [{ path: '/settings', label: '설정', icon: <GearIcon />, order: 50 }],
  routes: [
    { path: 'settings', element: <SettingsPage /> },
    { path: 'settings/profile', element: <ProfilePage /> },
    { path: 'settings/backup', element: <BackupPage /> },
  ],
  settingsItems: [
    { path: '/settings/profile', label: '프로필', description: '닉네임, 국적, 기준통화', order: 10 },
    { path: '/settings/backup', label: '백업', description: 'JSON 내보내기·가져오기', order: 90 },
  ],
}
