-- =============================================================================
-- 공통 함수: 모든 테이블이 함께 쓰는 트리거 함수
-- 실행 순서: 1번째 (profiles 등 모든 테이블보다 먼저)
-- =============================================================================

-- 행 수정 시 공통 컬럼을 서버에서 맞춘다.
--   version    : 수정할 때마다 이전 값 + 1 (클라이언트가 보낸 값은 무시)
--   updated_at : 수정 시각(now())
--   created_at, user_id : 바꿀 수 없다 (이전 값 유지)
-- 각 테이블에서 아래처럼 연결한다.
--   create trigger <테이블>_set_row_meta before update on public.<테이블>
--     for each row execute function public.set_row_meta();
create or replace function public.set_row_meta()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.version    := old.version + 1;
  new.updated_at := now();
  new.created_at := old.created_at;
  new.user_id    := old.user_id;
  return new;
end;
$$;

comment on function public.set_row_meta() is
  '공통 트리거 함수: 행 수정 시 version 을 1 올리고 updated_at 을 현재 시각으로 바꾸며, created_at 과 user_id 는 바꾸지 못하게 한다';
