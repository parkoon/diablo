-- 라운드 확정을 한 트랜잭션으로 묶는다.
--
-- 클라이언트가 rounds → round_rosters → matches 를 순차 insert 하면
-- 중간에 끊겼을 때 매치 없는 유령 라운드가 남는다. 그 명단이 출전율의
-- 분모(roster_count)에 그대로 들어가 이후 매칭 우선순위를 왜곡한다.
--
-- SECURITY INVOKER 로 두어 RLS 가 그대로 적용된다 —
-- 운영진이 아니면 내부 insert 가 정책에 걸려 실패한다.
-- @see docs/PLANNING.md §6.5, docs/TECH-SPEC.md §4.4

create or replace function public.create_round(
  p_play_date date,
  p_seq       int,
  p_roster_ids uuid[],
  p_matches   jsonb
)
returns public.rounds
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_round public.rounds;
begin
  if not public.is_admin() then
    raise exception '라운드는 운영진만 만들 수 있습니다'
      using errcode = '42501';
  end if;

  if coalesce(array_length(p_roster_ids, 1), 0) = 0 then
    raise exception '명단이 비어 있습니다'
      using errcode = '23514';
  end if;

  insert into public.rounds (play_date, seq, status)
  values (p_play_date, p_seq, 'confirmed')
  returning * into v_round;

  insert into public.round_rosters (round_id, member_id)
  select v_round.id, m
  from unnest(p_roster_ids) as m;

  insert into public.matches (round_id, court_no, a1, a2, b1, b2)
  select v_round.id,
         (m ->> 'court_no')::int,
         (m ->> 'a1')::uuid,
         (m ->> 'a2')::uuid,
         (m ->> 'b1')::uuid,
         (m ->> 'b2')::uuid
  from jsonb_array_elements(p_matches) as m;

  return v_round;
end $$;

revoke all on function public.create_round(date, int, uuid[], jsonb) from public;
grant execute on function public.create_round(date, int, uuid[], jsonb) to authenticated;

-- 미완 매치(void)를 운영진이 되돌릴 수 있어야 하므로 status 갱신 경로를 열어둔다.
-- 참가자용 GRANT 는 이미 update(games_a, games_b, status) 로 좁혀져 있고,
-- void 로의 전환은 RLS 의 "admin write" 정책만 통과시킨다.
comment on function public.create_round(date, int, uuid[], jsonb) is
  '라운드 · 명단 · 매치를 한 트랜잭션으로 생성한다. 운영진 전용.';
