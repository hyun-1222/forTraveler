# forTraveler
여행 지출관리 모바일 우선 웹앱 (React + TypeScript, Supabase)

## 참고 문서
- 요구사항 원본: `docs/PRD.md`. 작업 전에 관련 절을 먼저 읽는다.
- 구현과 PRD가 다르면 구현하지 말고 먼저 사용자에게 물어본다.
- 단계별 작업 프롬프트: `docs/claude-code-prompts.md`
- 진행 상황: `docs/PROGRESS.md` (단계가 끝날 때마다 갱신)

## 스택
- Vite + React 18 + TypeScript(strict)
- React Router, TanStack Query, React Hook Form + Zod, Recharts
- Supabase(PostgreSQL + Auth + RLS), Dexie(IndexedDB)
- 테스트: Vitest

## 폴더·모듈
- PRD '기술 구조'의 폴더 구조를 따른다.
- 공통은 `src/core`, 기능 모듈은 `src/apps/budget` (추후 `src/apps/diary`), 앱 껍데기는 `src/shell`.
- 모듈끼리 서로의 내부 파일을 직접 import 하지 않는다. 공유가 필요하면 `src/core`로 올린다.
- 각 모듈은 `routes.tsx`로 자기 탭·라우트를 등록한다.

## 데이터 접근
- 화면은 DB를 직접 부르지 않고 Repository 인터페이스만 쓴다. (화면 → 훅 → Repository → 구현체)
- 구현체는 `SupabaseRepo`와 `LocalRepo`(Dexie) 두 가지.
- 쓰기는 "변경 1건 = Repository 메서드 1회" 단위로 한다.

## DB 규칙
- 모든 테이블·컬럼에 한국어 `COMMENT`를 단다.
- 기본키는 `id`가 아니라 `<대상>_id`, 이름 컬럼은 `name`이 아니라 `<대상>_name`.
- 같은 의미는 같은 컬럼명을 쓴다 (PRD '데이터 모델'의 컬럼명 규칙 표). 새 의미면 표에 먼저 추가한다.
- 일시 컬럼은 `_at`을 쓴다.
- 모든 테이블에 `user_id`, `version`, `created_at`, `updated_at`, `deleted_at`.
- TypeScript 타입과 JSON 백업 키도 같은 snake_case 컬럼명을 쓴다.
- ID는 클라이언트에서 만드는 UUID v4. 삭제는 소프트 삭제(`deleted_at`).

## 금액·계산
- 금액은 DB `numeric`, 코드에서는 decimal 라이브러리. `number`(부동소수점)로 금액 계산 금지.
- 사용자가 입력한 값만 저장한다. 평균환율·잔액·원화 환산값은 저장하지 않고 `src/apps/budget/domain`의 순수 함수로 계산한다.
- 계산값은 화면에서 회색 + `(≈ ...)`로 표시한다.

## 시간·통화
- 시각은 `timestamptz` + `time_zone`(IANA) 컬럼, 날짜만 있는 값은 `date`.
- 기준통화를 KRW로 하드코딩하지 않는다. 항상 프로필/여행의 `base_currency`를 쓴다.

## 보안·환경
- Supabase URL·anon key는 `.env.local`에만 둔다. 소스와 커밋에 키를 넣지 않는다 (저장소에는 키 이름만 적힌 `.env.example`).
- 키가 없으면 로컬 모드(LocalRepo)로 실행한다.

## UI
- 모바일 우선, 기준 폭 360px. 화면 문구는 한국어.
- 필수 입력은 라벨 뒤에 빨간 `*`.

## 범위
- PRD에 '추후'로 표시된 기능은 구현하지 않되, 나중에 붙이기 쉽게 구조만 고려한다.

## 작업 방식
- 한 단계에 한 기능만 한다.
- 시작 전에 계획을 보여준다.
- 끝나면 테스트·타입체크·린트를 돌리고, 사용자가 브라우저에서 확인할 항목을 목록으로 알려준다.
- 커밋은 사용자가 허락한 뒤에만 한다.
- 커밋 메시지는 한국어, `[단계N] 내용` 형식.
