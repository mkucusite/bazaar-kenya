-- 1. The admin PIN lives here, scrambled, instead of in the site's public code. It is an extra lock on the
--    admin screen; what protects the data is the admin role checked by every policy.
create table if not exists public.admin_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pin_hash text not null,
  failed int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.admin_pins enable row level security;
revoke all on public.admin_pins from anon, authenticated;

create or replace function public.admin_pin_ready() returns boolean language sql stable security definer set search_path = public as $$
  select has_role(auth.uid(), 'admin'::app_role) and exists (select 1 from admin_pins where user_id = auth.uid())
$$;

-- Answers 'ok', 'wrong' or 'locked'. Five wrong tries lock it for 15 minutes.
create or replace function public.check_admin_pin(p_pin text) returns text language plpgsql security definer set search_path = public, extensions as $$
declare row admin_pins;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Admins only'; end if;
  select * into row from admin_pins where user_id = auth.uid() for update;
  if not found then return 'wrong'; end if;
  if row.locked_until > now() then return 'locked'; end if;
  if row.pin_hash = crypt(p_pin, row.pin_hash) then
    update admin_pins set failed = 0, locked_until = null where user_id = row.user_id;
    return 'ok';
  end if;
  update admin_pins set failed = case when row.failed >= 4 then 0 else row.failed + 1 end,
    locked_until = case when row.failed >= 4 then now() + interval '15 minutes' end where user_id = row.user_id;
  return case when row.failed >= 4 then 'locked' else 'wrong' end;
end $$;

-- The first PIN is chosen by the admin; changing it later needs the current one.
create or replace function public.set_admin_pin(p_new text, p_current text default null) returns text language plpgsql security definer set search_path = public, extensions as $$
declare answer text;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Admins only'; end if;
  if p_new !~ '^[0-9]{6,10}$' then raise exception 'Use 6 to 10 numbers'; end if;
  if exists (select 1 from admin_pins where user_id = auth.uid()) then
    answer := check_admin_pin(coalesce(p_current, ''));
    if answer <> 'ok' then return answer; end if;
  end if;
  insert into admin_pins (user_id, pin_hash) values (auth.uid(), crypt(p_new, gen_salt('bf', 10)))
  on conflict (user_id) do update set pin_hash = excluded.pin_hash, failed = 0, locked_until = null, updated_at = now();
  return 'ok';
end $$;

-- 2. One decision settles every open report on an item: put it back online, or keep it hidden.
create or replace function public.admin_decide_report(p_kind text, p_item uuid, p_restore boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Admins only'; end if;
  if p_kind = 'ad' then
    update ads set is_hidden_by_report = not p_restore where id = p_item;
    update ad_reports set status = 'resolved', reviewed_by = auth.uid(), reviewed_at = now() where ad_id = p_item and status <> 'resolved';
  elsif p_kind = 'event' then
    update events set is_hidden_by_report = not p_restore where id = p_item;
    update event_reports set status = 'resolved', reviewed_by = auth.uid(), reviewed_at = now() where event_id = p_item and status <> 'resolved';
  elsif p_kind = 'campaign' then
    update banner_campaigns set is_hidden_by_report = not p_restore where id = p_item;
    update banner_reports set status = 'resolved', reviewed_by = auth.uid(), reviewed_at = now() where banner_id = p_item and status <> 'resolved';
  else raise exception 'Unknown kind'; end if;
end $$;

revoke execute on function public.admin_pin_ready(), public.check_admin_pin(text), public.set_admin_pin(text, text), public.admin_decide_report(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.admin_pin_ready(), public.check_admin_pin(text), public.set_admin_pin(text, text), public.admin_decide_report(text, uuid, boolean) to authenticated;

-- 3. A report hides the item at once, so admins must hear about it. One notice per item until it is settled.
create or replace function public.notify_admins_on_report() returns trigger language plpgsql security definer set search_path = public as $$
declare item uuid; earlier int; name text;
begin
  item := (to_jsonb(new) ->> tg_argv[0])::uuid;
  execute format('select count(*) from %I where %I = $1 and id <> $2 and status <> ''resolved''', tg_table_name, tg_argv[0]) into earlier using item, new.id;
  if earlier > 0 then return new; end if;
  execute format('select %I from %I where id = $1', tg_argv[2], tg_argv[1]) into name using item;
  insert into notifications (user_id, title, body, type, link)
  select user_id, 'Reported and hidden: ' || left(coalesce(name, 'an item'), 80), left(new.reason, 200), 'admin_report', '/admin?tab=reports'
  from user_roles where role = 'admin';
  return new;
end $$;
revoke execute on function public.notify_admins_on_report() from public, anon, authenticated;
drop trigger if exists trg_notify_admins_report on public.ad_reports;
create trigger trg_notify_admins_report after insert on public.ad_reports for each row execute function notify_admins_on_report('ad_id', 'ads', 'title');
drop trigger if exists trg_notify_admins_report on public.event_reports;
create trigger trg_notify_admins_report after insert on public.event_reports for each row execute function notify_admins_on_report('event_id', 'events', 'title');
drop trigger if exists trg_notify_admins_report on public.banner_reports;
create trigger trg_notify_admins_report after insert on public.banner_reports for each row execute function notify_admins_on_report('banner_id', 'banner_campaigns', 'business_name');

-- 4. Admins can verify people and businesses, and remove a business page.
drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles" on public.profiles for update to authenticated using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists "Admins can update businesses" on public.business_profiles;
create policy "Admins can update businesses" on public.business_profiles for update to authenticated using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists "Admins can delete businesses" on public.business_profiles;
create policy "Admins can delete businesses" on public.business_profiles for delete to authenticated using (has_role(auth.uid(), 'admin'::app_role));
