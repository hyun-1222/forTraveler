# 진행 상황

단계가 끝날 때마다 상태를 갱신한다. 상태: 대기 / 완료

| 단계 | 내용 | 상태 |
| --- | --- | --- |
| 0 | 저장소 준비 (git, .gitignore, CLAUDE.md, PROGRESS.md) | 완료 |
| 1 | 프로젝트 골격: Vite·React·TS, 모듈 구조, Repository 인터페이스와 로컬 구현, 국가·통화 데이터 | 완료 |
| 2 | 가입·로그인·로그아웃 (Supabase Auth, 키가 없으면 로컬 모드) | 완료 |
| 3 | 설정: 프로필, 내 지갑, 카테고리, JSON 백업 | 완료 |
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

### 2단계 (2026-12-07)
- 마이그레이션(Supabase SQL Editor에서 이 순서로 실행):
  1. `supabase/migrations/20261207000001_common_functions.sql` — 공통 트리거 함수 `set_row_meta()`
  2. `supabase/migrations/20261207000002_profiles.sql` — profiles 테이블, 한국어 COMMENT, RLS(본인 행만)
- 인증은 `AuthService` 인터페이스 뒤에 두 구현: `SupabaseAuth`, `LocalAuth`(브라우저 저장, PBKDF2 해시, 개발·체험용).
- 저장소(`Repository`)는 인증이 주는 사용자 ID로 행을 구분한다. 1단계의 임시 로컬 사용자 ID는 없앴다.
- 프로필은 앱이 Repository로 저장한다(DB 트리거 아님). 서버 모드에서 저장이 실패하면 다음 로그인 때 가입 정보(user_metadata)로 다시 만든다.
- 기본값 만들기: `AppModule.onUserCreated` 에 모듈이 등록 → shell 이 모아 가입 직후 호출. 가계부는 `apps/budget/defaults.ts`(3단계에서 채움). 지금은 가입 직후에만 불린다.
- Supabase 설정 필요: Authentication > Providers > Email 의 Confirm email 끄기, URL Configuration 에 `http://localhost:5173` 추가(재설정 메일 링크용).
- `.env.local` 은 빈 값으로 만들어 두었다(빈 값 = 로컬 모드).

### 3단계 (2026-12-07)
- 마이그레이션(2단계 파일 다음에 이 순서로 실행):
  3. `supabase/migrations/20261207000003_budget_wallets.sql` — 내 지갑, COMMENT, RLS
  4. `supabase/migrations/20261207000004_budget_categories.sql` — 지출 카테고리, COMMENT, RLS, 규칙 트리거(대그룹 최대 10개, 소그룹은 대그룹 아래만)
- 기본값 만들기(`apps/budget/defaults.ts`): 기본 지갑 2개 + 기본 대그룹 8개. 가입 직후에만 불린다(사용자 결정). 이미 있으면 만들지 않는다(지갑은 기본+종류, 카테고리는 기본+대그룹+이름으로 확인). 2단계에서 만든 계정에는 기본값이 없으니 새로 가입해서 확인.
- 설정 항목 등록: `AppModule.settingsItems`. shell 이 모아 설정 탭 목록을 만든다(프로필 10 · 내 지갑 20 · 지출 카테고리 30 · 백업 90).
- 프로필: 국적을 바꾸면 확인 시트("기준통화도 ○○로 바뀌어요") → 확인하면 국적·기준통화 함께 변경, 취소하면 그대로. 그 뒤 직접 바꾼 기준통화는 유지(사용자 결정). 기준통화 변경은 이후 새 여행에만 적용 안내.
- 내 지갑: 추가할 때 종류를 먼저 고르면 이름 칸에 예시(외화충전카드 → 트래블월렛 등). 순서 변경은 ↑↓ 버튼(바뀐 행마다 update 1회), 줄마다 '수정' 버튼. 지갑 종류는 만든 뒤 바꿀 수 없다. 여행 연결 확인 `wallets/usage.ts` 는 지금 항상 false → 5단계에서 구현.
- 카테고리: 소그룹·추가 대그룹 줄에 '수정' 버튼(기본 대그룹은 없음). 아이콘은 이름으로 저장(`categories/icons.ts`, 이모지로 표시). 추가 대그룹은 이름·아이콘 수정 가능. 소그룹이 남은 대그룹, 같은 상위 아래 같은 이름은 거부. 지출 확인 `categories/usage.ts` 는 지금 항상 false → 6단계에서 구현.
- 백업(`core/data/backup.ts`): 백업 대상은 `BACKUP_TABLES`(types.ts)에 등록된 테이블. 새 테이블은 그 단계에서 한 줄 추가. 삭제된 행도 내보낸다(왕복 동일·삭제 전파). 가져올 때 user_id 는 현재 사용자로, 프로필 이메일은 현재 계정 것 유지.
  - 가져오기 전 미리보기(테이블별 건수), 가져온 뒤 결과(추가·바뀜·그대로·삭제 건수). `importAll` 이 결과를 돌려준다.
  - 병합: 기본키가 같으면 updated_at 최신 우선. 다른 계정 백업을 병합해 대그룹이 10개를 넘으면 거부(전체 교체 안내).
  - 전체 교체: 파일에 없는 기존 행은 소프트 삭제(프로필은 제외).
  - 로컬 모드는 한 트랜잭션. 서버 모드는 테이블별 upsert 라 네트워크 오류 시 일부만 반영될 수 있고, 덮어쓴 행의 version·updated_at 은 DB 트리거가 다시 정한다.
