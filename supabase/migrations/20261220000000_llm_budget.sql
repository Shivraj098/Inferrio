-- Daily spending ledger for the plain-English intake.
--
-- Before each model call the app reserves that call's worst-case cost here.
-- The reservation is a single atomic statement, so concurrent requests cannot
-- push the day's total past the cap. After the call, the reservation is
-- corrected to the real cost. Amounts are whole micro-dollars (1 USD = 1,000,000).
--
-- To apply: Supabase dashboard > SQL Editor > paste this file > Run.

create table if not exists public.llm_budget (
  day             date primary key,
  reserved_micro  bigint not null default 0 check (reserved_micro >= 0)
);

-- Reserves p_amount for p_day if the day's total stays within p_cap.
create or replace function public.reserve_llm_budget(
  p_day date,
  p_amount bigint,
  p_cap bigint
) returns table (allowed boolean, reserved bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reserved bigint;
begin
  if p_amount < 0 or p_cap < 1 then
    raise exception 'invalid budget arguments';
  end if;
  if p_amount > p_cap then
    return query select false, 0::bigint;
    return;
  end if;

  -- The WHERE clause is evaluated under the row lock, so two callers can never both fit under the cap.
  insert into public.llm_budget as b (day, reserved_micro)
  values (p_day, p_amount)
  on conflict (day) do update set reserved_micro = b.reserved_micro + p_amount
    where b.reserved_micro + p_amount <= p_cap
  returning b.reserved_micro into v_reserved;

  if v_reserved is null then
    select b.reserved_micro into v_reserved from public.llm_budget b where b.day = p_day;
    return query select false, coalesce(v_reserved, 0::bigint);
    return;
  end if;
  return query select true, v_reserved;
end;
$$;

-- Replaces a call's reservation with its actual cost.
create or replace function public.settle_llm_budget(
  p_day date,
  p_reserved bigint,
  p_actual bigint
) returns void
language sql
security definer
set search_path = public
as $$
  update public.llm_budget
     set reserved_micro = greatest(0, reserved_micro - p_reserved + p_actual)
   where day = p_day;
$$;

alter table public.llm_budget enable row level security;
revoke all on table public.llm_budget from anon, authenticated;
grant all on table public.llm_budget to service_role;
revoke all on function public.reserve_llm_budget(date, bigint, bigint) from public, anon, authenticated;
revoke all on function public.settle_llm_budget(date, bigint, bigint) from public, anon, authenticated;
grant execute on function public.reserve_llm_budget(date, bigint, bigint) to service_role;
grant execute on function public.settle_llm_budget(date, bigint, bigint) to service_role;
