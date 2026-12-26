-- Paid features are granted by the server only, after the payment provider confirms.

alter table public.payments
  add column if not exists credits_used integer not null default 0,
  add column if not exists provider_ref text,
  add column if not exists fulfilled_at timestamptz;

create or replace function public.config_price(p_key text, p_default numeric)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(regexp_replace(value, '[^0-9.]', '', 'g'), '')::numeric from site_config where key = p_key), p_default)
$$;

-- What a purchase must cost at least. Null means it cannot be sold.
create or replace function public.payment_price(p_package text, p_ad uuid default null, p_banner uuid default null, p_event uuid default null, p_product uuid default null)
returns numeric language sql stable security definer set search_path = public as $$
  select case p_package
    when 'bump' then config_price('boost_bump_price', 49)
    when 'silver' then config_price('boost_silver_price', 299)
    when 'gold' then config_price('boost_gold_price', 599)
    when 'credits' then 5
    when 'banner_basic_banner' then config_price('campaign_basic_banner_price', 500)
    when 'banner_featured_business' then config_price('campaign_featured_business_price', 1000)
    when 'banner_category_sponsor' then config_price('campaign_category_sponsor_price', 2000)
    when 'banner_creation' then (select case when category = 'politician' then coalesce(nullif(config_price('post_politics_fee', 0), 0), 1000)
                                             else coalesce(nullif(config_price('post_banner_fee', 0), 0), 500) end from banner_campaigns where id = p_banner)
    when 'politician_profile_claim' then config_price('politician_claim_price', 10000)
    when 'politician_promotion' then 500
    when 'banner_boost' then 500
    when 'campaign_boost' then 500
    when 'event_boost' then 500
    when 'event_ticket' then coalesce((select ticket_price from events where id = p_event and is_paid), (select price from ads where id = p_ad))
    when 'digital_product' then (select price from digital_products where id = p_product)
  end
$$;

-- Hands over what was bought, once.
create or replace function public.fulfil_payment(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare p payments; days int;
begin
  select * into p from payments where id = p_id for update;
  if not found or p.payment_status <> 'completed' or p.fulfilled_at is not null then return false; end if;
  update payments set fulfilled_at = now() where id = p_id;

  if p.credits_used > 0 then
    update credits set balance = greatest(balance - p.credits_used, 0), updated_at = now() where user_id = p.user_id;
  end if;

  if p.package_type = 'credits' then
    if exists (select 1 from credits where user_id = p.user_id) then
      update credits set balance = balance + p.amount::int, updated_at = now() where user_id = p.user_id;
    else
      insert into credits (user_id, balance) values (p.user_id, p.amount::int);
    end if;
    insert into credit_purchases (user_id, credits_amount, price, payment_id) values (p.user_id, p.amount::int, p.amount, p.id);

  elsif p.package_type in ('bump', 'silver', 'gold') then
    days := case p.package_type when 'gold' then 14 when 'silver' then 7 end;
    update ads set updated_at = now(),
      created_at = case when p.package_type = 'bump' then now() else created_at end,
      badge = case when p.package_type = 'bump' then badge else p.package_type end,
      expires_at = case when p.package_type = 'bump' then expires_at else now() + make_interval(days => days) end
    where id = p.ad_id;

  elsif p.package_type in ('banner_creation', 'banner_basic_banner', 'banner_featured_business', 'banner_category_sponsor', 'politician_profile_claim') then
    update banner_campaigns set status = 'active', payment_id = p.id, amount_paid = p.amount, starts_at = now(),
      ends_at = case when p.package_type = 'politician_profile_claim' then null else now() + interval '30 days' end, updated_at = now()
    where id = p.banner_id;

  elsif p.package_type in ('banner_boost', 'campaign_boost', 'politician_promotion') then
    perform apply_banner_promotion(p.banner_id, p.amount);
    if p.package_type = 'politician_promotion' then
      update banner_campaigns set status = 'active', payment_id = p.id, starts_at = now()
      where id = p.banner_id and package_type = 'politician_profile_boost';
    end if;

  elsif p.package_type = 'event_boost' then
    perform apply_event_promotion(p.event_id, p.amount);

  elsif p.package_type = 'event_ticket' then
    update event_rsvps set status = 'confirmed' where payment_id = p.id;
  end if;
  return true;
end $$;

-- Browser visitors cannot set the paid parts of a row themselves.
create or replace function public.is_browser_visitor()
returns boolean language sql stable set search_path = public as $$
  select current_user in ('anon', 'authenticated') and not coalesce(has_role(auth.uid(), 'admin'::app_role), false)
$$;

create or replace function public.guard_ads() returns trigger language plpgsql set search_path = public as $$
begin
  if not is_browser_visitor() then return new; end if;
  if tg_op = 'INSERT' then
    new.badge := 'standard'; new.expires_at := null; new.views_count := 0; new.contacts_count := 0;
    new.report_count := 0; new.is_hidden_by_report := false;
  else
    new.badge := old.badge; new.expires_at := old.expires_at; new.created_at := old.created_at; new.user_id := old.user_id;
    new.views_count := old.views_count; new.contacts_count := old.contacts_count;
    new.report_count := old.report_count; new.is_hidden_by_report := old.is_hidden_by_report;
  end if;
  return new;
end $$;

create or replace function public.guard_events() returns trigger language plpgsql set search_path = public as $$
begin
  if not is_browser_visitor() then return new; end if;
  if tg_op = 'INSERT' then
    new.promotion_amount := 0; new.promoted_until := null; new.attendee_count := 0; new.views_count := 0;
    new.report_count := 0; new.is_hidden_by_report := false;
  else
    new.promotion_amount := old.promotion_amount; new.promoted_until := old.promoted_until; new.user_id := old.user_id;
    new.attendee_count := old.attendee_count; new.views_count := old.views_count;
    new.report_count := old.report_count; new.is_hidden_by_report := old.is_hidden_by_report;
  end if;
  return new;
end $$;

create or replace function public.guard_banner_campaigns() returns trigger language plpgsql set search_path = public as $$
declare free_first boolean;
begin
  if not is_browser_visitor() then return new; end if;
  if tg_op = 'INSERT' then
    new.amount_paid := 0; new.payment_id := null; new.promotion_amount := 0; new.promoted_until := null;
    new.impressions := 0; new.clicks := 0; new.votes_count := 0; new.likes_count := 0;
    new.report_count := 0; new.is_hidden_by_report := false; new.admin_revoked := false;
    if new.status = 'active' then
      -- One free showcase banner per account; everything else is paid.
      free_first := new.package_type = 'self_serve' and new.position = 'showcase'
        and coalesce(new.category, '') not in ('politician', 'political', 'politician_claim')
        and coalesce((select value from site_config where key = 'require_payment_banner'), 'false') <> 'true'
        and not exists (select 1 from banner_campaigns b where b.user_id = new.user_id and coalesce(b.category, '') not in ('politician', 'political', 'politician_claim'));
      if not free_first then new.status := 'pending_payment'; end if;
    end if;
  else
    if not (old.status = 'pending_payment' and new.status = 'payment_failed') then new.status := old.status; end if;
    new.user_id := old.user_id; new.position := old.position; new.package_type := old.package_type; new.category := old.category;
    new.amount_paid := old.amount_paid; new.payment_id := old.payment_id; new.starts_at := old.starts_at; new.ends_at := old.ends_at;
    new.promotion_amount := old.promotion_amount; new.promoted_until := old.promoted_until;
    new.impressions := old.impressions; new.clicks := old.clicks; new.votes_count := old.votes_count; new.likes_count := old.likes_count;
    new.report_count := old.report_count; new.is_hidden_by_report := old.is_hidden_by_report; new.admin_revoked := old.admin_revoked;
  end if;
  return new;
end $$;

create or replace function public.guard_digital_products() returns trigger language plpgsql set search_path = public as $$
begin
  if is_browser_visitor() then
    new.approval_status := 'pending'; new.is_featured := false; new.is_verified_seller := false; new.views_count := 0;
  end if;
  return new;
end $$;

create or replace function public.guard_event_rsvps() returns trigger language plpgsql set search_path = public as $$
declare e record;
begin
  if not is_browser_visitor() then return new; end if;
  select is_paid, ticket_price, capacity, attendee_count into e from events where id = new.event_id;
  if e.is_paid and coalesce(e.ticket_price, 0) > 0 then raise exception 'This event needs a paid ticket'; end if;
  if e.capacity > 0 and coalesce(e.attendee_count, 0) >= e.capacity then raise exception 'This event is full'; end if;
  new.status := 'confirmed'; new.payment_id := null; new.ticket_type := 'free';
  return new;
end $$;

create or replace function public.count_event_attendee() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'confirmed' and (tg_op = 'INSERT' or old.status is distinct from 'confirmed') then
    perform increment_event_attendees(new.event_id);
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_ads on public.ads;
create trigger trg_guard_ads before insert or update on public.ads for each row execute function guard_ads();
drop trigger if exists trg_guard_events on public.events;
create trigger trg_guard_events before insert or update on public.events for each row execute function guard_events();
drop trigger if exists trg_guard_banner_campaigns on public.banner_campaigns;
create trigger trg_guard_banner_campaigns before insert or update on public.banner_campaigns for each row execute function guard_banner_campaigns();
drop trigger if exists trg_guard_digital_products on public.digital_products;
create trigger trg_guard_digital_products before insert on public.digital_products for each row execute function guard_digital_products();
drop trigger if exists trg_guard_event_rsvps on public.event_rsvps;
create trigger trg_guard_event_rsvps before insert on public.event_rsvps for each row execute function guard_event_rsvps();
drop trigger if exists trg_count_event_attendee on public.event_rsvps;
create trigger trg_count_event_attendee after insert or update of status on public.event_rsvps for each row execute function count_event_attendee();

-- Users could give themselves credits and completed payments.
drop policy if exists "Users can insert own credits" on public.credits;
drop policy if exists "Users can insert payments" on public.payments;

do $$
declare f text;
begin
  foreach f in array array[
    'fulfil_payment(uuid)', 'payment_price(text,uuid,uuid,uuid,uuid)',
    'apply_banner_promotion(uuid,numeric)', 'apply_event_promotion(uuid,numeric)', 'increment_event_attendees(uuid)',
    'enqueue_email(text,jsonb)', 'delete_email(text,bigint)', 'read_email_batch(text,integer,integer)', 'move_to_dlq(text,text,bigint,jsonb)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- Boosts and paid banners end when their time is up.
create or replace function public.expire_paid_features() returns void language sql security definer set search_path = public as $$
  update ads set badge = 'standard', expires_at = null where badge in ('silver', 'gold') and expires_at < now();
  update banner_campaigns set status = 'expired' where status = 'active' and ends_at < now();
$$;
revoke execute on function public.expire_paid_features() from public, anon, authenticated;
select cron.schedule('expire-paid-features', '*/30 * * * *', 'select public.expire_paid_features()');

-- Only admins hand out the verified badge.
create or replace function public.guard_verified() returns trigger language plpgsql set search_path = public as $$
begin
  if is_browser_visitor() then
    new.is_verified := case when tg_op = 'UPDATE' then old.is_verified else false end;
    if tg_table_name = 'directory_profiles' then
      new := jsonb_populate_record(new, jsonb_build_object('is_featured', case when tg_op = 'UPDATE' then (to_jsonb(old)->>'is_featured')::boolean else false end));
    end if;
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','business_profiles','directory_profiles','political_parties'] loop
    execute format('drop trigger if exists trg_guard_verified on public.%I', t);
    execute format('create trigger trg_guard_verified before insert or update on public.%I for each row execute function guard_verified()', t);
  end loop;
end $$;
