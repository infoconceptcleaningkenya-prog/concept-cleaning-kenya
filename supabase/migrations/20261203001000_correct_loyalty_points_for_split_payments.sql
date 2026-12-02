-- Calculate points from the cumulative approved payments for each completed booking.
-- This supports instalments and serializes concurrent payment approvals.
create or replace function public.process_customer_loyalty_for_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_client_id uuid;
  v_total_paid numeric(14,2);
  v_target_points integer;
  v_already_points integer;
  v_new_points integer;
  v_referral_id uuid;
  v_referrer_id uuid;
  v_tx_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_booking_id::text, 0));

  select b.client_id, c.user_id
    into v_client_id, v_user_id
  from public.bookings b
  left join public.clients c on c.id = b.client_id
  where b.id = p_booking_id
    and b.status = 'completed';

  if v_user_id is null then
    return;
  end if;

  select coalesce(sum(amount), 0)
    into v_total_paid
  from public.income_records
  where booking_id = p_booking_id
    and status = 'approved'
    and amount > 0;

  if v_total_paid <= 0 then
    return;
  end if;

  insert into public.customer_loyalty_accounts(user_id, client_id)
  values (v_user_id, v_client_id)
  on conflict (user_id) do update
    set client_id = coalesce(public.customer_loyalty_accounts.client_id, excluded.client_id);

  v_target_points := floor(v_total_paid / 100)::integer;
  select coalesce(sum(points), 0)
    into v_already_points
  from public.customer_loyalty_transactions
  where user_id = v_user_id
    and transaction_type = 'service_earned'
    and reference_type = 'booking'
    and reference_id = p_booking_id;

  v_new_points := v_target_points - v_already_points;
  if v_new_points > 0 then
    insert into public.customer_loyalty_transactions
      (user_id, points, transaction_type, reference_type, reference_id, event_key, description)
    values
      (v_user_id, v_new_points, 'service_earned', 'booking', p_booking_id,
       'service-booking:' || p_booking_id::text || ':' || v_target_points::text,
       'Cumulative approved payments for a completed service: 1 point per KSh 100')
    on conflict (event_key) do nothing
    returning id into v_tx_id;

    if v_tx_id is not null then
      update public.customer_loyalty_accounts
         set points_balance = points_balance + v_new_points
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
  end if;
end;
$$;
