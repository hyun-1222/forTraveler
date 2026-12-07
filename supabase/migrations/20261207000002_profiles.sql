-- =============================================================================
-- profiles: 사용자 프로필 (공통 테이블, 가계부·일기가 함께 사용)
-- 실행 순서: 2번째 (20261207000001_common_functions.sql 다음)
-- =============================================================================

create table public.profiles (
  user_id       uuid        primary key references auth.users (id) on delete cascade,
  email         text        not null,
  nickname      text        not null check (char_length(nickname) between 1 and 20),
  country_code  char(2)     not null check (country_code ~ '^[A-Z]{2}$'),
  base_currency char(3)     not null check (base_currency ~ '^[A-Z]{3}$'),
  version       integer     not null default 1,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);

comment on table  public.profiles               is '사용자 프로필';
comment on column public.profiles.user_id       is '사용자 ID, 기본키 (인증 사용자 ID와 같음)';
comment on column public.profiles.email         is '로그인 이메일';
comment on column public.profiles.nickname      is '닉네임 (1~20자)';
comment on column public.profiles.country_code  is '국적 국가 코드 (ISO 3166-1 alpha-2)';
comment on column public.profiles.base_currency is '기준통화 코드 (ISO 4217). 바꾸면 이후 새로 만드는 여행에만 적용';
comment on column public.profiles.version       is '동기화용 행 버전 (수정마다 1 증가)';
comment on column public.profiles.created_at    is '생성 일시';
comment on column public.profiles.updated_at    is '수정 일시';
comment on column public.profiles.deleted_at    is '삭제 일시 (소프트 삭제, null 이면 유효)';

-- 수정 시 version·updated_at 자동 갱신 (공통 함수)
create trigger profiles_set_row_meta
  before update on public.profiles
  for each row execute function public.set_row_meta();

-- RLS: 본인 행만 읽고 쓴다. 삭제는 소프트 삭제(update)만 하므로 delete 정책은 두지 않는다.
alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
