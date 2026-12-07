import type { AppModule } from '@/core/module'
import { HomeIcon, ReceiptIcon, WalletIcon } from '@/core/ui'
import { createBudgetDefaults } from './defaults'
import ExpensesPage from './expenses/ExpensesPage'
import HomePage from './home/HomePage'
import WalletsPage from './wallets/WalletsPage'

/** 가계부 모듈: 홈 · 지출 · 지갑 탭 */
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
  ],
  onUserCreated: createBudgetDefaults,
}
