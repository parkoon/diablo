# 기술 스펙 v0.2

> 기획서: [PLANNING.md](./PLANNING.md) v1.1
> 원칙은 동일하다 — **목적에 직접 기여하지 않는 것은 만들지 않는다.**

---

## 1. 스택

조회 시점 최신 버전 (2026-07-30).

| 영역 | 패키지 | 버전 |
|---|---|---|
| 빌드 | `vite` | 8.2.0 |
| 언어 | `typescript` | latest |
| UI | `react` / `react-dom` | 19.2.8 |
| 스타일 | `tailwindcss` | 4.3.3 |
| 컴포넌트 | `shadcn/ui` | CLI 최신 |
| 서버 상태 | `@tanstack/react-query` | 5.101.4 |
| 클라이언트 상태 | `zustand` | 5.0.14 |
| URL 상태 | `nuqs` | 2.9.4 |
| 폼 | `react-hook-form` | 7.84.0 |
| 스키마 | `zod` | 4.4.3 |
| BaaS | `@supabase/supabase-js` | latest |
| 라우팅 | `react-router` | v7 — **추가 필요** (§2.3) |
| 테스트 | `vitest` + Playwright MCP | latest |

**Node** v24.18.1 / **npm** 11.16.0

---

## 2. 아키텍처 결정

### 2.1 매칭 엔진은 클라이언트 순수 함수

```
입력  →  명단(실력점수 · 출전율 · 최근 만남) + 고정 페어
출력  →  3코트 배정 + 휴식자
```

| 후보 | 판단 |
|---|---|
| **클라이언트 순수 TS 함수** ✅ | 1,965 케이스라 즉시 끝남. 단위 테스트가 쉽고 서버 왕복이 없다 |
| Supabase Edge Function | 서버 검증이 가능하지만 배포·디버깅 비용이 붙는다. 클럽 내부용이라 불필요 |
| DB 함수 (plpgsql) | 조합 탐색을 SQL로 짜는 것은 유지보수가 어렵다 |

> 순수 함수이므로 `vitest`로 시나리오 테스트를 촘촘히 짤 수 있다.
> 매칭 품질은 이 프로젝트의 핵심이라 **테스트 가능성을 최우선**으로 본다.

### 2.2 axios는 쓸 데가 없다 ⚠️

Supabase 통신은 `@supabase/supabase-js`가 전담한다 (내부적으로 `fetch` 사용).
매칭 엔진도 클라이언트에서 돌므로 **호출할 외부 REST API가 없다.**

| 선택지 | 결과 |
|---|---|
| **axios 미설치** (권장) | 의존성 하나 감소. 지금 구조에서 잃는 것이 없다 |
| 설치만 하고 미사용 | 번들에 안 들어가지만 package.json에 남아 혼선 |
| 억지로 사용처 생성 | 매칭을 Edge Function으로 빼야 함 — 복잡도만 증가 |

> **결정 필요.** 기본은 미설치로 진행하고, 나중에 외부 API가 생기면 그때 추가한다.

### 2.3 react-router가 필요하다

화면이 3개(라운드 / 랭킹 / 관리)이므로 라우팅이 필요하고,
**`nuqs`는 라우터 어댑터 위에서 동작**한다 (`nuqs/adapters/react-router`).
nuqs를 쓰기로 한 이상 라우터는 선택이 아니다.

### 2.4 인증 — 회원 로그인 (전원 계정)

**결정 근거: 랭킹이 시상·대표 선발에 쓰인다.**
불이익이 걸린 데이터는 **누가 기록했는지 검증 가능해야** 한다.

```
회원(로그인)  →  전부 조회 + 자기가 뛴 매치의 스코어 기록
운영진        →  + 라운드 생성/확정, 스코어 수정, 회원·타이틀·페어·게스트 관리
비로그인      →  아무것도 못 함
```

**왜 소프트 신원(기기에 이름 저장)으로는 부족한가**

```sql
-- 하고 싶은 검증
using (current_member_id() in (a1, a2, b1, b2))

-- anon 상태에서는 auth.uid()가 null
-- → "당신이 그 매치에서 뛰었나"를 서버가 판단할 수 없다
-- → 클라이언트 검증만 남는데, 콘솔에서 우회 가능
```

> **Supabase anon key는 클라이언트에 노출된다.**
> 프론트에서 버튼을 비활성화하는 것은 보안이 아니다 — 브라우저 콘솔에서 테이블을 직접 호출할 수 있다.
> 시상 근거가 되는 기록이라면 **RLS로 강제해야** 한다. 실제 방어선은 그것 하나뿐이다.

**읽기도 인증 필요로 한다**

회원 전원이 계정을 갖게 되므로 `anon`에게 열어둘 이유가 사라진다.
읽기까지 `authenticated`로 막으면 **URL 유출 리스크가 통째로 소멸**한다.

**로그인 방식 — 비밀번호 (이메일 발송 없음)**

| 방식 | 판단 |
|---|---|
| **비밀번호** ✅ | 운영진이 계정 생성 후 초기 비밀번호 전달. **이메일 발송 0건** |
| 매직링크 | ❌ Supabase 내장 SMTP는 **2건/시간** — 30명 온보딩에 15시간 |
| 전화 OTP | ❌ SMS 제공자 연동 + 건당 과금 |

> 매직링크를 쓰려면 커스텀 SMTP(Resend 등)를 붙여야 한다.
> 30명짜리 클럽에 그 설정을 얹는 것은 과하다. 비밀번호로 충분하다.

**게스트는 계정이 없다**

`members.auth_id = null`. 로그인할 수 없고 결과도 기록할 수 없다.
게스트가 낀 매치는 **같은 매치의 회원 참가자**가 기록한다.
4명 전원이 게스트인 경우는 현실적으로 없고, 발생하면 운영진이 기록한다.

---

## 3. 상태 관리 분담

세 가지 상태 도구의 경계를 명확히 한다.

| 도구 | 담당 | 예 |
|---|---|---|
| **React Query** | Supabase 서버 상태 | 회원 목록, 라운드 이력, 랭킹, 전적 |
| **Zustand** | 확정 전 클라이언트 상태 | 명단 체크박스 선택, 매칭 결과(미확정), 결과 입력 임시값 |
| **nuqs** | URL로 공유·복원할 상태 | 랭킹 탭, 날짜 필터 |

**핵심 규칙**

```
서버에 저장된 것       →  React Query (단일 진실 공급원)
저장 전 편집 중인 것    →  Zustand
새로고침해도 남아야 할 것 →  nuqs
```

> 매칭 결과는 **운영진이 OK를 누르기 전까지 Zustand**에 있다.
> OK 시 Supabase에 insert하고 React Query 캐시를 무효화한다.

---

## 4. DB 스키마

### 4.1 테이블

```sql
-- 회원 (게스트 포함)
create table members (
  id         uuid primary key default gen_random_uuid(),
  auth_id    uuid unique references auth.users(id) on delete set null,  -- 게스트는 null
  name       text not null,
  is_guest   boolean not null default false,
  role       text not null default 'member' check (role in ('admin','member')),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  -- 게스트는 계정을 가질 수 없다
  constraint guest_has_no_account check (not (is_guest and auth_id is not null))
);

-- 전국대회 타이틀 (운영진이 직접 등록)
create table titles (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references members(id) on delete cascade,
  name       text not null,
  tier       text not null check (tier in ('ranking','non_ranking')),
  result     text not null check (result in ('winner','runner_up','semifinal','quarterfinal','main_draw')),
  year       int  not null check (year between 1980 and 2100),
  created_at timestamptz not null default now()
);

-- 라운드
create table rounds (
  id         uuid primary key default gen_random_uuid(),
  play_date  date not null,
  seq        int  not null check (seq > 0),
  status     text not null default 'draft' check (status in ('draft','confirmed','done')),
  created_at timestamptz not null default now(),
  unique (play_date, seq)
);

-- 라운드 명단
create table round_rosters (
  round_id  uuid references rounds(id)  on delete cascade,
  member_id uuid references members(id) on delete cascade,
  primary key (round_id, member_id)
);

-- 매치 (코트 1면 = 1세트)
create table matches (
  id         uuid primary key default gen_random_uuid(),
  round_id   uuid not null references rounds(id) on delete cascade,
  court_no   int  not null check (court_no between 1 and 3),
  a1 uuid not null references members(id),
  a2 uuid not null references members(id),
  b1 uuid not null references members(id),
  b2 uuid not null references members(id),
  games_a     int,
  games_b     int,
  status      text not null default 'scheduled'
              check (status in ('scheduled','done','void')),
  recorded_by uuid references members(id),   -- 트리거가 강제로 채운다
  recorded_at timestamptz,
  created_at  timestamptz not null default now(),

  unique (round_id, court_no),

  -- 4명 중복 금지
  constraint distinct_players check (
    a1 <> a2 and a1 <> b1 and a1 <> b2 and
    a2 <> b1 and a2 <> b2 and b1 <> b2
  ),

  -- ★ 유효 스코어만 저장 가능 (6:0 ~ 6:5)
  constraint valid_score check (
    status <> 'done' or (
      (games_a = 6 and games_b between 0 and 5) or
      (games_b = 6 and games_a between 0 and 5)
    )
  )
);

-- 고정 페어
create table fixed_pairs (
  id        uuid primary key default gen_random_uuid(),
  member_a  uuid not null references members(id) on delete cascade,
  member_b  uuid not null references members(id) on delete cascade,
  scope     text not null check (scope in ('permanent','round')),
  round_id  uuid references rounds(id) on delete cascade,
  constraint ordered_pair check (member_a < member_b),
  constraint round_scope  check ((scope = 'round') = (round_id is not null))
);
```

> ★ **`valid_score` 제약이 기획서 §5.3을 DB 레벨에서 강제한다.**
> 6:5는 유효(5:5 타이브레이크 결과), 7:5·7:6·6:6은 삽입 자체가 실패한다.
> 애플리케이션 버그가 있어도 **불가능한 스코어가 저장될 수 없다.**
> 룰 정확성이 1순위 요구사항이므로 검증을 가장 낮은 계층에 둔다.

### 4.2 뷰

```sql
-- 회원별 누적 전적 + 실력점수
create view member_stats as
with per_member as (
  select m.id as member_id,
         count(*) filter (where won)                        as wins,
         count(*) filter (where not won)                    as losses,
         sum(games_for)                                     as games_won,
         sum(games_against)                                 as games_lost,
         count(*)                                           as sets_played
  from members m
  join lateral ( /* matches를 4인분으로 펼쳐 승패·득실 산출 */ ) x on true
  where not m.is_guest
  group by m.id
)
select *,
       -- 득실률
       case when games_won + games_lost = 0 then 0.5
            else games_won::numeric / (games_won + games_lost) end as game_win_rate,
       -- 실력점수: 표본 10세트 미만이면 0.5로 shrinkage
       case when sets_played >= 10
            then games_won::numeric / nullif(games_won + games_lost, 0)
            else ( coalesce(games_won::numeric / nullif(games_won + games_lost, 0), 0.5) * sets_played
                   + 0.5 * (10 - sets_played) ) / 10
       end as skill
from per_member;

-- 랭킹
create view member_rankings as
select m.id,
       m.name,
       coalesce(t.title_points, 0)              as title_points,
       coalesce(s.wins, 0)                      as club_points,   -- 승 1점
       coalesce(t.title_points, 0) + coalesce(s.wins, 0) as total_points
from members m
left join member_stats s on s.member_id = m.id
left join (
  select member_id, sum(
    case tier when 'ranking' then
      case result when 'winner' then 100 when 'runner_up' then 60
                  when 'semifinal' then 35 when 'quarterfinal' then 20
                  else 10 end
    else
      case result when 'winner' then 50 when 'runner_up' then 30
                  when 'semifinal' then 18 when 'quarterfinal' then 10
                  else 5 end
    end
  ) as title_points
  from titles group by member_id
) t on t.member_id = m.id
where not m.is_guest;
```

> 비랭킹 배점은 **곱셈·반올림이 아니라 명시적 상수**로 둔다.
> `35 × 0.5 = 17.5`의 반올림 방향이 DB마다 다를 수 있어 값을 직접 박는다.

### 4.3 그날의 출전율

```sql
-- 특정 날짜의 회원별 출전율 (매칭 우선순위 입력값)
select r.member_id,
       count(*)                                as roster_count,
       count(*) filter (where played)          as played_count,
       count(*) filter (where played)::numeric / count(*) as play_rate
from ...
where rounds.play_date = $1
group by r.member_id;
```

> 기획서 §4.2 — 출전율은 **날짜 단위로 리셋**된다. 게스트도 회원과 동일하게 처리된다.

### 4.4 RLS 정책

**판정 함수**

```sql
-- 로그인한 사용자의 members.id
create function public.current_member_id() returns uuid
language sql security definer stable set search_path = public
as $$ select id from members where auth_id = auth.uid() $$;

create function public.is_admin() returns boolean
language sql security definer stable set search_path = public
as $$ select exists (
  select 1 from members where auth_id = auth.uid() and role = 'admin'
) $$;
```

**anon은 전부 차단**

```sql
revoke all on all tables in schema public from anon;
```

> 회원 전원이 계정을 가지므로 `anon`에게 열어둘 것이 없다. **URL 유출 리스크가 소멸한다.**

**공통 패턴** — `members` · `titles` · `rounds` · `round_rosters` · `fixed_pairs`

```sql
alter table <t> enable row level security;

create policy "member read" on <t>
  for select to authenticated using (true);

create policy "admin write" on <t>
  for all to authenticated using (is_admin()) with check (is_admin());
```

**`matches` — 참가자 본인만 기록 ★**

```sql
alter table matches enable row level security;

create policy "member read" on matches
  for select to authenticated using (true);

-- 자기가 뛴 매치를, 아직 결과가 없을 때, done으로 확정하는 것만
create policy "participant records score" on matches
  for update to authenticated
  using (
    status = 'scheduled'
    and current_member_id() in (a1, a2, b1, b2)
  )
  with check (status = 'done');

create policy "admin write" on matches
  for all to authenticated using (is_admin()) with check (is_admin());
```

**컬럼 보호는 GRANT 가 아니라 트리거로 한다**

컬럼 단위 `GRANT` 로 좁히는 방법도 있지만, 실제 구현은 **트리거 강제**를 택했다.
`GRANT` 는 컬럼을 빼는 것으로 끝나지만, 트리거는 **값을 덮어써서** 우회 자체를 없앤다.

```sql
-- insert: 기록자 필드는 항상 비운다
create function public.guard_match_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.recorded_by := null;
  new.recorded_at := null;
  return new;
end $$;

-- update: 선수 구성 변경 차단 + 기록자 각인
create function public.guard_match_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if new.a1 is distinct from old.a1 or new.a2 is distinct from old.a2
    or new.b1 is distinct from old.b1 or new.b2 is distinct from old.b2
    or new.round_id is distinct from old.round_id
    or new.court_no is distinct from old.court_no then
      raise exception '참가자 구성은 운영진만 변경할 수 있습니다'
        using errcode = 'check_violation';
    end if;
  end if;

  if old.status = 'scheduled' and new.status = 'done' then
    new.recorded_by := public.current_member_id();
    new.recorded_at := now();
  else
    -- 그 외 경로에서는 기록자를 임의로 바꿀 수 없다
    new.recorded_by := old.recorded_by;
    new.recorded_at := old.recorded_at;
  end if;
  return new;
end $$;
```

> 클라이언트가 `recorded_by`에 남의 이름을 넣는 것이 **구조적으로 불가능**하다.
> 값은 서버가 `auth.uid()`로부터 직접 유도하고, 그 외 경로에서는 이전 값을 되돌려 놓는다.
>
> 정정(`done` → `done`)에서도 `recorded_by`는 **최초 기록자로 유지된다.**
> 운영진이 스코어를 고쳐도 "누가 원래 기록했는가"는 지워지지 않는다.
>
> 선수 구성 변경 차단이 여기 있는 이유는 RLS 만으로는 부족하기 때문이다 —
> 참가자는 `scheduled → done` 업데이트 권한이 있으므로, 같은 요청에 선수까지
> 바꿔 넣는 것을 막을 수단이 정책 조건만으로는 없다.

### 4.5 라운드 확정 RPC

라운드 확정은 `rounds` · `round_rosters` · `matches` 세 테이블에 걸친다.
클라이언트에서 순차 insert 하면 중간에 끊겼을 때 **매치 없는 유령 라운드**가 남고,
그 명단이 출전율의 분모(`roster_count`)로 잡혀 이후 매칭 우선순위를 왜곡한다.

```sql
create function public.create_round(
  p_play_date date, p_seq int, p_roster_ids uuid[], p_matches jsonb
) returns rounds
language plpgsql security invoker
```

> `security invoker` 이므로 **RLS 가 그대로 적용된다** — 운영진이 아니면 내부 insert 가
> "admin write" 정책에 걸려 트랜잭션째로 롤백된다. 권한 검사를 두 곳에 두지 않는다.

**이 설계의 성질**

| 동작 | 비로그인 | 회원 | 매치 참가자 | 운영진 |
|---|---|---|---|---|
| 조회 | ❌ | ✅ | ✅ | ✅ |
| 스코어 기록 (`scheduled` → `done`) | ❌ | ❌ | ✅ **1회만** | ✅ |
| 기록된 스코어 수정 | ❌ | ❌ | ❌ | ✅ |
| 선수 구성 변경 | ❌ | ❌ | ❌ | ✅ |
| 라운드 생성·확정 | ❌ | ❌ | ❌ | ✅ |
| 회원·타이틀·페어 관리 | ❌ | ❌ | ❌ | ✅ |

> 참가자의 쓰기는 **매치당 1회로 잠긴다.** `done`이 되면 `using (status = 'scheduled')`에 걸려
> 본인도 더는 수정할 수 없다. 정정은 운영진 경로로만 가능하다.
>
> **시상·대표 선발의 근거가 되는 기록이므로**, 누가 무엇을 언제 기록했는지가 항상 남는다.

---

## 5. 프로젝트 구조

```
src/
  app/
    router.tsx            라우트 정의
    providers.tsx         QueryClient · NuqsAdapter · Auth
    guards.tsx            RequireAuth / RequireAdmin
  pages/
    LoginPage.tsx         이메일 + 비밀번호
    RoundPage.tsx         명단 → 매칭 → 결과 입력
    RankingPage.tsx       종합 / 타이틀 / 클럽 전적
    AdminPage.tsx         회원 · 타이틀 · 페어 · 게스트 (운영진 전용)
  features/
    round/
      roster-select/      명단 체크박스 (Zustand)
      matching/           매칭 실행 · 결과 표시
      score-entry/        스코어 6버튼 입력
    ranking/
    admin/
  entities/
    member.ts             타입 + zod 스키마
    round.ts
    match.ts
    title.ts
  lib/
    matching/
      engine.ts           ★ 순수 함수 — 순차 앵커 3회
      priority.ts         우선순위 점수
      score.ts            매칭 점수 (가중치 상수)
      types.ts
      engine.test.ts      vitest
    supabase/
      client.ts
      queries/            React Query 훅
    constants.ts          코트 3면 · 가중치 · K=10 등 상수
  components/ui/          shadcn
```

> **`lib/matching/`은 Supabase를 몰라야 한다.** 순수 입출력만 다룬다.
> 이래야 테스트가 쉽고, 나중에 Edge Function으로 옮겨도 코드가 그대로 간다.

---

## 6. 매칭 엔진 인터페이스

```ts
// lib/matching/types.ts
export type Candidate = {
  memberId: string
  skill: number          // 0~1, 표본 부족 시 shrinkage 적용됨
  playRate: number       // 그날 출전율. 명단 첫 라운드는 0
  idleRounds: number     // 마지막 출전 이후 쉰 라운드 수
  isGuest: boolean
}

export type PairConstraint = { a: string; b: string }

export type MatchAssignment = {
  courtNo: 1 | 2 | 3
  teamA: [string, string]
  teamB: [string, string]
}

export type MatchingResult = {
  assignments: MatchAssignment[]
  resting: string[]
  score: number          // 총 매칭 점수 (디버깅·튜닝용)
}

export function buildRound(
  candidates: Candidate[],
  pairs: PairConstraint[],
  courts: number,        // 기본 3, 인원 부족 시 2 또는 1
): MatchingResult
```

**알고리즘** (기획서 §6.1)

```
1. 우선순위 정렬  →  playRate 오름차순, 동점이면 idleRounds 내림차순
2. 코트 1: 앵커 = 1순위, 나머지 3명 전탐색   C(n-1,3) × 3분할
3. 코트 2: 남은 인원에서 동일
4. 코트 3: 남은 인원에서 동일
5. 남은 인원 = 휴식
```

**매칭 점수** (기획서 §6.4 — `constants.ts`에 상수로)

```ts
export const WEIGHTS = {
  fairness:  0.35,
  balance:   0.25,
  diversity: 0.20,
  cohesion:  0.20,
} as const

export const SKILL_SAMPLE_K = 10
export const COURTS = 3
export const MAX_FIXED_PAIRS = 3
```

---

## 7. 테스트 전략

| 계층 | 도구 | 대상 |
|---|---|---|
| 매칭 엔진 | **vitest** | 조합 정확성, 앵커 보장, 페어 제약, 인원 부족 케이스 |
| 스코어 검증 | **DB 제약** | 유효하지 않은 스코어 insert 실패 확인 |
| 화면 흐름 | **Playwright MCP** | 명단 선택 → 매칭 → OK → 결과 입력 → 랭킹 반영 |

**매칭 엔진 필수 테스트 케이스**

- [ ] 출전율 최저인 사람은 **반드시** 배정된다 (앵커 보장)
- [ ] 고정 페어는 항상 같은 팀
- [ ] 고정 페어 3쌍 + 명단 12명에서도 배정이 성립
- [ ] 명단 12명 → 휴식 0명, 전원 배정
- [ ] 명단 11명 → 2코트만 배정
- [ ] 명단 3명 → 배정 불가 반환
- [ ] 첫 라운드(전원 출전율 0) → 동률 처리로 크래시 없음
- [ ] 게스트가 한 팀에 몰리지 않음
- [ ] 동일 인원이 두 코트에 중복 배정되지 않음

---

## 8. 결정 현황

### 8.1 확정

| # | 항목 | 결정 |
|---|---|---|
| 1 | **axios** | **미설치** — 호출할 외부 API가 없다 (§2.2) |
| 2 | **react-router** | **v7 추가** — nuqs 어댑터 요구사항 (§2.3) |
| 3 | **인증** | **회원 전원 계정 + 비밀번호 로그인** (§2.4) |
| 4 | **스코어 기록 권한** | **매치 참가자 4명만.** RLS로 강제 (§4.4) |
| 5 | 기록자 각인 | 트리거가 `recorded_by` 강제 — 자기 신고 불가 (§4.4) |
| 6 | anon 접근 | 전면 차단 — 읽기도 인증 필요 (§4.4) |
| 7 | 매칭 엔진 위치 | 클라이언트 순수 함수 (§2.1) |
| 8 | 스코어 검증 | DB CHECK 제약으로 강제 (§4.1) |
| 9 | 상태 분담 | React Query / Zustand / nuqs (§3) |
| 10 | 프로젝트 구조 | bulletproof-react 레이어 + ESLint 단방향 의존 강제 |
| 11 | 코드 분할 | 라우트별 lazy — 관리 화면을 일반 회원이 받지 않는다 |
| 12 | 배포 | **Vercel + GitHub 연동** (`parkoon/diablo`) |
| 13 | keepalive cron | **두지 않는다** (§9.2) |

### 8.2 배포 설정

Vercel 에 등록할 환경변수는 두 개뿐이다.

```
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

> `VITE_*` 는 **빌드 시점에 번들로 들어간다.** 런타임 주입이 아니므로
> 값을 바꾸면 재배포가 필요하다.
>
> publishable key 는 클라이언트에 노출되도록 설계된 값이라 번들에 들어가도 문제없다.
> 방어선은 RLS 다 (§4.4).

#### SPA fallback (`vercel.json`)

라우팅이 경로 기반(`/round`, `/ranking`, `/admin`)이라 정적 호스팅에 그대로 올리면
**주소창 직접 입력·새로고침·북마크 진입에서 404** 가 난다. 서버에 그 경로의 파일이
없기 때문이다. 화면 안에서 탭을 눌러 이동할 때는 멀쩡하므로 개발 중에는 드러나지 않고,
모임 현장에서 새로고침 한 번에 터진다.

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

Vercel 은 재작성 전에 실제 파일을 먼저 찾으므로 `/assets/*.js` 같은 요청은
그대로 서빙되고, 남는 경로만 `index.html` 로 넘어가 라우터가 처리한다.

---

## 9. Supabase 무료 티어 운영 제약

| 항목 | Free 한도 | 우리 상황 |
|---|---|---|
| **Auth MAU** | 50,000명 | 30명 — 여유 충분 |
| DB 용량 | 500 MB | 라운드 5개/주 × 3매치 ≈ **연 780행** — 무시할 수준 |
| 대역폭 | 5 GB/월 | 충분 |
| 프로젝트 수 | 2개 | 1개면 됨 |
| **이메일 발송** | **2건/시간** | ⚠️ §9.1 |
| **일시정지** | **1주 미사용 시** | ⚠️ §9.2 |

### 9.1 이메일 2건/시간 → 비밀번호 로그인으로 회피

매직링크·가입 확인 메일이 시간당 2건으로 제한된다. 30명 온보딩에 15시간이 걸린다.

```
운영진이 Supabase 대시보드에서 계정 생성 → 초기 비밀번호를 개별 전달
→ 이메일 발송 0건. 제약을 아예 만나지 않는다.
```

> 비밀번호 재설정도 메일이 필요하므로, **운영진이 대시보드에서 직접 변경**하는 것으로 처리한다.
> 30명 규모에서는 이게 커스텀 SMTP를 붙이는 것보다 싸다.

### 9.2 1주 미사용 시 일시정지 — 대응하지 않는다

주 1회 모임이면 경계선이라, 우천·명절로 한 주 쉬면 프로젝트가 정지될 수 있다.

**그래도 keepalive cron 을 두지 않기로 했다.**

| 판단 근거 | |
|---|---|
| 데이터 손실 없음 | 정지되어도 대시보드에서 Restore 하면 몇 분 안에 복구된다 |
| 자연 활성 가능성 | 모임 때 17명이 앱을 열고, 랭킹이 시상에 걸려 있어 주중에도 열람이 발생한다 |
| 기획 원칙 | keepalive 는 매칭·기록·랭킹 어디에도 기여하지 않는다 (§0 "목적에 직접 기여하지 않는 것은 만들지 않는다") |

> 되돌릴 수 있는 사고를 막으려고 상시 동작하는 장치를 두는 것은 값이 맞지 않는다.
> **실제로 한 번 정지당하면 그때 붙인다** — Vercel Cron 으로 5분이면 된다.
>
> GitHub Actions 를 쓰지 않는 이유도 있다. 저장소에 60일간 커밋이 없으면 스케줄
> 워크플로가 자동 비활성화되는데, 개발이 끝난 클럽 앱이 정확히 그 조건에 들어간다 —
> 막으려던 실패가 조용히 일어난다.

---

*2026-07-30 · v0.2*
