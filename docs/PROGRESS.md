# 진행 상황

단계가 끝날 때마다 상태를 갱신한다. 상태: 대기 / 완료

| 단계 | 내용 | 상태 |
| --- | --- | --- |
| 0 | 저장소 준비 (git, .gitignore, CLAUDE.md, PROGRESS.md) | 완료 |
| 1 | 프로젝트 골격: Vite·React·TS, 모듈 구조, Repository 인터페이스와 로컬 구현, 국가·통화 데이터 | 완료 |
| 2 | 가입·로그인·로그아웃 (Supabase Auth, 키가 없으면 로컬 모드) | 대기 |
| 3 | 설정: 프로필, 내 지갑, 카테고리, JSON 백업 | 대기 |
| 4 | 지갑: 충전·환전·인출, 평균환율 계산 함수와 단위 테스트 | 대기 |
| 5 | 여행: 추가·상세·수정·삭제, 여행 구간, 지갑 연결 | 대기 |
| 6 | 지출: 등록, 필터, 일괄 등록 | 대기 |
| 7 | 홈 대시보드 | 대기 |
| 8 | 리포트 | 대기 |
| 9 | Supabase 스키마·RLS 마이그레이션 정리와 배포 | 대기 |

## 단계별 메모

### 1단계 (2026-12-07)
- 버전: Vite 8, React 18.3, TypeScript 6, React Router 7(8은 React 19 필요), TanStack Query 5, Zod 4, Dexie 4, decimal.js 10, Vitest 5, ESLint 10.
- 모듈 경계는 ESLint `no-restricted-imports`로 검사한다(core→apps·shell 금지, 모듈 간 금지, shell은 routes만, `../../` 대신 `@/`).
- 로컬 모드의 user_id는 브라우저에서 만든 UUID(localStorage `fortraveler.local_user_id`). 2단계에서 로그인 사용자로 바꾼다.
- `exportAll`/`importAll`은 시그니처만 있다(3단계). SupabaseRepo는 뼈대만 있다(테이블은 9단계).
- 설정 탭의 국가·통화 선택기와 표기 예시는 확인용 임시 화면이다. 3단계에서 실제 설정 화면으로 바꾼다.
- 빌드 번들 640KB(gzip 195KB): 로컬 모드에서도 supabase-js가 들어 있다. 필요하면 나중에 코드 분할.
