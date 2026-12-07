import { budgetModule } from '@/apps/budget/routes'
import { tripsModule } from '@/core/trips/routes'
import type { AppModule, TabDefinition } from '@/core/module'
import { settingsModule } from './settings/routes'

/**
 * 앱에 등록된 모듈. 새 모듈(추후 apps/diary)은 routes.tsx 를 만들고 여기에 한 줄 추가한다.
 */
export const MODULES: readonly AppModule[] = [budgetModule, tripsModule, settingsModule]

/** 모든 모듈의 탭을 order 순으로: 홈 › 지출 › 여행 › 지갑 › 설정 */
export const TABS: readonly TabDefinition[] = MODULES.flatMap((m) => m.tabs).sort((a, b) => a.order - b.order)
