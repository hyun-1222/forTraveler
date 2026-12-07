import type { SettingsItem } from '@/core/module'
import { MODULES } from './modules'

/**
 * 모든 모듈이 등록한 설정 항목, 순서대로: 프로필 › 내 지갑 › 지출 카테고리 › 백업.
 * modules.ts → 설정 화면 → 이 파일 → modules.ts 로 순환하므로, 불러올 때가 아니라 호출할 때 모은다.
 */
export function getSettingsItems(): SettingsItem[] {
  return MODULES.flatMap((m) => m.settingsItems ?? []).sort((a, b) => a.order - b.order)
}
