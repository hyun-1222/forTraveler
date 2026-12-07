import { NavLink } from 'react-router'
import type { TabDefinition } from '@/core/module'
import s from './shell.module.css'

export function TabBar({ tabs }: { tabs: readonly TabDefinition[] }) {
  return (
    <nav className={s.tabBar} aria-label="주요 메뉴">
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end={tab.path === '/'}
          className={({ isActive }) => [s.tab, isActive && s.tabActive].filter(Boolean).join(' ')}
        >
          {tab.icon}
          <span className={s.tabLabel}>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
