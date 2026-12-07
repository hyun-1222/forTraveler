import type { AppModule } from '@/core/module'
import { HomeIcon, ReceiptIcon, WalletIcon } from '@/core/ui'
import CategoriesPage from './categories/CategoriesPage'
import { createBudgetDefaults } from './defaults'
import ExpensesPage from './expenses/ExpensesPage'
import HomePage from './home/HomePage'
import MyWalletsPage from './wallets/MyWalletsPage'
import WalletsPage from './wallets/WalletsPage'

/** 가계부 모듈: 홈 · 지출 · 지갑 탭, 설정의 내 지갑 · 지출 카테고리 */
export const budgetModule: AppModule = {
  id: 'budget',
  tabs: [
    { path: '/', label: '홈', icon: <HomeIcon />, order: 10 },
    { path: '/expenses', label: '지출', icon: <ReceiptIcon />, order: 20 },
    { path: '/wallets', label: '지갑', icon: <WalletIcon />, order: 40 },
  ],
  routes: [
    { index: true, element: <HomePage /> },
    { path: 'expenses', element: <ExpensesPage /> },
    { path: 'wallets', element: <WalletsPage /> },
    { path: 'settings/wallets', element: <MyWalletsPage /> },
    { path: 'settings/categories', element: <CategoriesPage /> },
  ],
  settingsItems: [
    { path: '/settings/wallets', label: '내 지갑', description: '현금, 카드 등 결제수단', order: 20 },
    { path: '/settings/categories', label: '지출 카테고리', description: '대그룹·소그룹과 아이콘', order: 30 },
  ],
  onUserCreated: createBudgetDefaults,
}
