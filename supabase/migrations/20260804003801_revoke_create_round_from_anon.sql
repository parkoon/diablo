-- Supabase 기본 권한(ALTER DEFAULT PRIVILEGES)이 신규 함수에 anon EXECUTE 를 자동 부여한다.
-- 기술 스펙 §4.4 "anon 은 전부 차단" 원칙에 맞춰 회수한다.
-- 함수 내부에서 is_admin() 이 걸러주긴 하지만, 방어선을 하나만 두지 않는다.
revoke execute on function public.create_round(date, int, uuid[], jsonb) from anon;
