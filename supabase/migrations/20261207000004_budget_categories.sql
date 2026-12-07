-- =============================================================================
-- budget_categories: 지출 카테고리 (대그룹 + 소그룹 2단계)
-- 실행 순서: 4번째 (20261207000003_budget_wallets.sql 다음)
-- =============================================================================

create table public.budget_categories (
  category_id        uuid        primary key,
  user_id            uuid        not null references auth.users (id) on delete cascade,
  parent_category_id uuid        references public.budget_categories (category_id),
  category_name      text        not null check (char_length(btrim(category_name)) between 1 and 20),
  icon               text,
  is_default         boolean     not null default false,
  sort_order         integer     not null default 0,
  version            integer     not null default 1,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  deleted_at         timestamptz,
  constraint budget_categories_not_self_parent check (parent_category_id is distinct from category_id)
);

comment on table  public.budget_categories                    is '지출 카테고리. parent_category_id 가 null 이면 대그룹(최대 10개), 있으면 소그룹';
comment on column public.budget_categories.category_id        is '지출 카테고리 ID, 기본키 (클라이언트에서 만든 UUID)';
comment on column public.budget_categories.user_id            is '소유 사용자 ID';
comment on column public.budget_categories.parent_category_id is '상위 카테고리 ID (null 이면 대그룹, 대그룹만 가리킬 수 있음)';
comment on column public.budget_categories.category_name      is '카테고리 이름 (1~20자)';
comment on column public.budget_categories.icon               is '아이콘 이름 (대그룹만 사용, 예: hotel, food)';
comment on column public.budget_categories.is_default         is '기본 카테고리 여부 (수정·삭제 불가)';
comment on column public.budget_categories.sort_order         is '표시 순서 (작을수록 위)';
comment on column public.budget_categories.version            is '동기화용 행 버전 (수정마다 1 증가)';
comment on column public.budget_categories.created_at         is '생성 일시';
comment on column public.budget_categories.updated_at         is '수정 일시';
comment on column public.budget_categories.deleted_at         is '삭제 일시 (소프트 삭제, null 이면 유효)';

create index budget_categories_user_id_idx on public.budget_categories (user_id);
create index budget_categories_parent_idx  on public.budget_categories (parent_category_id);

-- 수정 시 version·updated_at 자동 갱신 (공통 함수)
create trigger budget_categories_set_row_meta
  before update on public.budget_categories
  for each row execute function public.set_row_meta();

-- -----------------------------------------------------------------------------
-- 카테고리 규칙 검사 (앱에서도 같은 규칙을 검사한다)
--   1. 삭제되지 않은 대그룹은 사용자당 최대 10개
--   2. 소그룹의 상위는 같은 사용자의 대그룹이어야 한다 (소그룹 아래 소그룹 금지)
-- -----------------------------------------------------------------------------
create or replace function public.budget_categories_check_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  group_count integer;
  parent_row  public.budget_categories%rowtype;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  if new.parent_category_id is null then
    -- 새로 대그룹이 되는 경우(추가, 복원, 소그룹→대그룹)만 개수를 센다
    if tg_op = 'INSERT' or old.deleted_at is not null or old.parent_category_id is not null then
      select count(*) into group_count
        from public.budget_categories
       where user_id = new.user_id
         and parent_category_id is null
         and deleted_at is null
         and category_id <> new.category_id;
      if group_count >= 10 then
        raise exception '대그룹은 최대 10개까지 만들 수 있어요.'
          using errcode = 'check_violation', hint = 'budget_categories_group_limit';
      end if;
    end if;
  else
    select * into parent_row from public.budget_categories where category_id = new.parent_category_id;
    if not found or parent_row.user_id <> new.user_id or parent_row.parent_category_id is not null then
      raise exception '소그룹은 대그룹 아래에만 만들 수 있어요.'
        using errcode = 'check_violation', hint = 'budget_categories_parent';
    end if;
  end if;

  return new;
end;
$$;

comment on function public.budget_categories_check_rules() is
  '지출 카테고리 규칙 검사 트리거 함수: 대그룹 최대 10개, 소그룹의 상위는 같은 사용자의 대그룹만';

create trigger budget_categories_check_rules
  before insert or update on public.budget_categories
  for each row execute function public.budget_categories_check_rules();

-- RLS: 본인 행만 읽고 쓴다. 삭제는 소프트 삭제(update)만 하므로 delete 정책은 두지 않는다.
alter table public.budget_categories enable row level security;

create policy "budget_categories_select_own" on public.budget_categories
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "budget_categories_insert_own" on public.budget_categories
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "budget_categories_update_own" on public.budget_categories
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
