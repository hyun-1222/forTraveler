import { useRepo } from '@/core/data'
import s from './shell.module.css'

/** 화면 구석에 현재 저장 모드를 작게 표시: 로컬(이 브라우저) / 서버(Supabase) */
export function ModeBadge() {
  const { mode } = useRepo()
  return (
    <span
      className={[s.modeBadge, mode === 'server' ? s.modeServer : s.modeLocal].join(' ')}
      title={mode === 'server' ? 'Supabase 서버에 저장합니다' : '이 브라우저(IndexedDB)에만 저장합니다'}
    >
      {mode === 'server' ? '서버' : '로컬'}
    </span>
  )
}
