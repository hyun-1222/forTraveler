import type { AppModule } from '@/core/module'
import { GearIcon } from '@/core/ui'
import SettingsPage from './SettingsPage'

/** 설정 화면은 shell 이 조립한다 (각 모듈의 설정 항목을 모아 보여줄 자리) */
export const settingsModule: AppModule = {
  id: 'settings',
  tabs: [{ path: '/settings', label: '설정', icon: <GearIcon />, order: 50 }],
  routes: [{ path: 'settings', element: <SettingsPage /> }],
}
