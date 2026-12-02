
-- A single, auditable points ledger prevents duplicate rewards.
create table if not exists public.customer_loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  points integer not null check (points <> 0),
  transaction_type text not null check (transaction_type in ('service_earned','referral_referrer','referral_referred','adjustment','redemption')),
  reference_type text,
  reference_id uuid,
  event_key text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create index if not exists customer_loyalty_transactions_user_created_idx
  on public.customer_loyalty_transactions(user_id, created_at desc);

alter table public.customer_loyalty_transactions enable row level security;

create or replace function public.sync_customer_loyalty_account_to_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
     set referral_code = new.referral_code,
         loyalty_points = new.points_balance,
         membership_tier = new.membership_tier,
         lifetime_spend = greatest(coalesce(lifetime_spend, 0), new.lifetime_spend)
   where user_id = new.user_id;
  return new;
end;
$$;

drop trigger if exists trg_sync_customer_loyalty_account_to_profile on public.customer_loyalty_accounts;
create trigger trg_sync_customer_loyalty_account_to_profile
after insert or update of referral_code, points_balance, membership_tier, lifetime_spend
on public.customer_loyalty_accounts
for each row execute function public.sync_customer_loyalty_account_to_profile();

create or replace function public.create_customer_loyalty_account_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.customer_loyalty_accounts(user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_loyalty_account on auth.users;
create trigger on_auth_user_created_loyalty_account
after insert on auth.users
for each row execute function public.create_customer_loyalty_account_for_auth_user();

insert into public.customer_loyalty_accounts(user_id)
select u.id
from auth.users u
on conflict (user_id) do nothing;

-- Synchronize pre-existing loyalty accounts to the profile fields used by the website.
update public.customer_loyalty_accounts
set points_balance = points_balance;

create or replace function public.process_customer_loyalty_for_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_client_id uuid;
  v_income record;
  v_points integer;
  v_referral_id uuid;
  v_referrer_id uuid;
  v_tx_id uuid;
begin
  select b.client_id, c.user_id
    into v_client_id, v_user_id
  from public.bookings b
  left join public.clients c on c.id = b.client_id
  where b.id = p_booking_id
    and b.status = 'completed';

  if v_user_id is null then
    return;
  end if;

  insert into public.customer_loyalty_accounts(user_id, client_id)
  values (v_user_id, v_client_id)
  on conflict (user_id) do update
    set client_id = coalesce(public.customer_loyalty_accounts.client_id, excluded.client_id);

  for v_income in
    select id, amount
    from public.income_records
    where booking_id = p_booking_id
      and status = 'approved'
      and amount > 0
    order by approved_at nulls last, created_at, id
  loop
    v_points := floor(v_income.amount / 100)::integer;

    if v_points > 0 then
      insert into public.customer_loyalty_transactions
        (user_id, points, transaction_type, reference_type, reference_id, event_key, description)
      values
        (v_user_id, v_points, 'service_earned', 'income_record', v_income.id,
         'service-income:' || v_income.id::text,
         '1 loyalty point per KSh 100 of approved payment for a completed service')
      on conflict (event_key) do nothing
      returning id into v_tx_id;

      if v_tx_id is not null then
        update public.customer_loyalty_accounts
           set points_balance = points_balance + v_points
         where user_id = v_user_id;
      end if;
      v_tx_id := null;
    end if;

    update public.customer_referrals
       set status = 'rewarded',
           verified_at = coalesce(verified_at, now()),
           rewarded_at = now()
     where referred_user_id = v_user_id
       and status in ('pending','verified')
    returning id, referrer_user_id into v_referral_id, v_referrer_id;

    if v_referral_id is not null then
      insert into public.customer_loyalty_accounts(user_id)
      values (v_referrer_id)
      on conflict (user_id) do nothing;

      insert into public.customer_loyalty_transactions
        (user_id, points, transaction_type, reference_type, reference_id, event_key, description)
      values
        (v_referrer_id, 500, 'referral_referrer', 'customer_referral', v_referral_id,
         'referral:' || v_referral_id::text || ':referrer',
         'Referral reward: first qualifying service completed and paid')
      on conflict (event_key) do nothing
      returning id into v_tx_id;

      if v_tx_id is not null then
        update public.customer_loyalty_accounts
           set points_balance = points_balance + 500
         where user_id = v_referrer_id;
      end if;
      v_tx_id := null;

      insert into public.customer_loyalty_transactions
        (user_id, points, transaction_type, reference_type, reference_id, event_key, description)
      values
        (v_user_id, 250, 'referral_referred', 'customer_referral', v_referral_id,
         'referral:' || v_referral_id::text || ':referred',
         'New customer referral reward: first qualifying service completed and paid')
      on conflict (event_key) do nothing
      returning id into v_tx_id;

      if v_tx_id is not null then
        update public.customer_loyalty_accounts
           set points_balance = points_balance + 250
         where user_id = v_user_id;
      end if;
      v_tx_id := null;
    end if;

    v_referral_id := null;
    v_referrer_id := null;
  end loop;
end;
$$;

create or replace function public.trg_process_loyalty_after_income_approval()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'approved'
     and new.booking_id is not null
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    perform public.process_customer_loyalty_for_booking(new.booking_id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_loyalty_after_income_approval on public.income_records;
create trigger trg_loyalty_after_income_approval
after insert or update of status on public.income_records
for each row execute function public.trg_process_loyalty_after_income_approval();

create or replace function public.trg_process_loyalty_after_booking_completion()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'completed'
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    perform public.process_customer_loyalty_for_booking(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_loyalty_after_booking_completion on public.bookings;
create trigger trg_loyalty_after_booking_completion
after insert or update of status on public.bookings
for each row execute function public.trg_process_loyalty_after_booking_completion();

 
-- Customer-facing read access is limited to each customer's own activity.
alter table public.customer_referrals enable row level security;

drop policy if exists "Customers can view referrals they made" on public.customer_referrals;
create policy "Customers can view referrals they made"
on public.customer_referrals
for select
to authenticated
using (auth.uid() = referrer_user_id);

drop policy if exists "Customers can view their own loyalty activity" on public.customer_loyalty_transactions;
create policy "Customers can view their own loyalty activity"
on public.customer_loyalty_transactions
for select
to authenticated
using (auth.uid() = user_id);
