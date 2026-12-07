import type { AppModule } from '@/core/module'
import { PlaneIcon } from '@/core/ui'
import TripsPage from './TripsPage'

/** 여행 (공통: 가계부·일기가 함께 쓰는 여행 화면) */
export const tripsModule: AppModule = {
  id: 'trips',
  tabs: [{ path: '/trips', label: '여행', icon: <PlaneIcon />, order: 30 }],
  routes: [{ path: 'trips', element: <TripsPage /> }],
}
