import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router'
import type { UserCreatedHook } from '@/core/auth'

/**
 * 기능 모듈 등록 형식. 각 모듈은 routes.tsx 에서 이 모양의 객체 하나를 내보내고,
 * shell 이 모든 모듈을 모아 하단 탭과 라우트를 만든다.
 */
export interface TabDefinition {
  /** 탭이 가리키는 경로 ('/', '/expenses' …) */
  path: string
  /** 탭 이름 (한국어) */
  label: string
  icon: ReactNode
  /** 탭 순서 (작을수록 왼쪽). 홈 10 · 지출 20 · 여행 30 · 지갑 40 · 설정 50 */
  order: number
}

/** 설정 탭 목록에 들어갈 항목. 화면은 모듈이 routes 에 직접 등록한다. */
export interface SettingsItem {
  /** 항목을 누르면 갈 경로 ('/settings/wallets' …) */
  path: string
  label: string
  /** 항목 아래 작은 설명 */
  description?: string
  /** 순서 (작을수록 위). 프로필 10 · 내 지갑 20 · 지출 카테고리 30 · 백업 90 */
  order: number
}

export interface AppModule {
  /** 모듈 이름 ('budget', 'trips' …) */
  id: string
  tabs: TabDefinition[]
  /** 하단 탭이 있는 기본 레이아웃 안에 들어갈 라우트 */
  routes: RouteObject[]
  /** 설정 탭에 보여줄 이 모듈의 항목 */
  settingsItems?: SettingsItem[]
  /** 가입 직후 이 모듈의 기본값을 만든다 (예: 가계부의 기본 지갑·카테고리) */
  onUserCreated?: UserCreatedHook
}
