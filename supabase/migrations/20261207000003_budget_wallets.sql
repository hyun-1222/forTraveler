-- =============================================================================
-- budget_wallets: 내 지갑 (결제수단). 여행마다 골라서 연결해 쓴다.
-- 실행 순서: 3번째 (20261207000002_profiles.sql 다음)
-- =============================================================================

create table public.budget_wallets (
  wallet_id   uuid        primary key,
  user_id     uuid        not null references auth.users (id) on delete cascade,
  wallet_name text        not null check (char_length(btrim(wallet_name)) between 1 and 30),
  wallet_type text        not null check (wallet_type in ('cash', 'card', 'auto_exchange', 'fx_card')),
  is_default  boolean     not null default false,
  sort_order  integer     not null default 0,
  version     integer     not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

comment on table  public.budget_wallets             is '내 지갑 (결제수단). 여행마다 골라서 여행 지갑으로 연결한다';
comment on column public.budget_wallets.wallet_id   is '내 지갑 ID, 기본키 (클라이언트에서 만든 UUID)';
comment on column public.budget_wallets.user_id     is '소유 사용자 ID';
comment on column public.budget_wallets.wallet_name is '지갑 이름 (1~30자)';
comment on column public.budget_wallets.wallet_type is '지갑 종류: cash 현금, card 체크/신용카드, auto_exchange 자동환전카드, fx_card 외화충전카드';
comment on column public.budget_wallets.is_default  is '기본 지갑 여부 (현금, 체크/신용카드는 삭제 불가, 이름만 변경 가능)';
comment on column public.budget_wallets.sort_order  is '표시 순서 (작을수록 위)';
comment on column public.budget_wallets.version     is '동기화용 행 버전 (수정마다 1 증가)';
comment on column public.budget_wallets.created_at  is '생성 일시';
comment on column public.budget_wallets.updated_at  is '수정 일시';
comment on column public.budget_wallets.deleted_at  is '삭제 일시 (소프트 삭제, null 이면 유효)';

create index budget_wallets_user_id_idx on public.budget_wallets (user_id);

-- 수정 시 version·updated_at 자동 갱신 (공통 함수)
create trigger budget_wallets_set_row_meta
  before update on public.budget_wallets
  for each row execute function public.set_row_meta();

-- RLS: 본인 행만 읽고 쓴다. 삭제는 소프트 삭제(update)만 하므로 delete 정책은 두지 않는다.
alter table public.budget_wallets enable row level security;

create policy "budget_wallets_select_own" on public.budget_wallets
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "budget_wallets_insert_own" on public.budget_wallets
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "budget_wallets_update_own" on public.budget_wallets
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
