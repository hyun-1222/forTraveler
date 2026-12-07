// 테스트 파일 맨 위에서 먼저 fake-indexeddb/auto 를 import 할 것 (Dexie 보다 먼저)
import { LocalDatabase, LocalRepo, newId } from '@/core/data'

/** 테스트용: 테스트마다 새 IndexedDB + 고정 사용자 */
export function testRepo(userId = newId()) {
  return new LocalRepo({ getUserId: async () => userId, db: new LocalDatabase(`test-${newId()}`) })
}
