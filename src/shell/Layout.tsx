import { Outlet } from 'react-router'
import { ModeBadge } from './ModeBadge'
import { TABS } from './modules'
import s from './shell.module.css'
import { TabBar } from './TabBar'

/** 앱 껍데기: 가운데 칼럼(최대 480px) + 내용 + 하단 탭바 */
export function Layout() {
  return (
    <div className={s.column}>
      <ModeBadge />
      <main className={s.main}>
        <Outlet />
      </main>
      <TabBar tabs={TABS} />
    </div>
  )
}
