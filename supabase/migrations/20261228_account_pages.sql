-- 1. Phone numbers on profiles are private. Owners read their own through a function.
revoke select on public.profiles from anon, authenticated;
do $$ declare cols text; begin
  select string_agg(quote_ident(column_name), ', ') into cols from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles' and column_name <> 'phone';
  execute 'grant select (' || cols || ') on public.profiles to anon, authenticated';
end $$;

create or replace function public.my_phone() returns text language sql stable security definer set search_path = public as $$
  select phone from profiles where id = auth.uid()
$$;
create or replace function public.admin_profiles() returns table (id uuid, full_name text, phone text, created_at timestamptz, is_verified boolean)
language sql stable security definer set search_path = public as $$
  select id, full_name, phone, created_at, is_verified from profiles
  where has_role(auth.uid(), 'admin'::app_role) order by created_at desc limit 200
$$;
revoke execute on function public.my_phone(), public.admin_profiles(), public.get_public_profile(uuid) from public, anon, authenticated;
grant execute on function public.my_phone(), public.admin_profiles() to authenticated;

-- 2. Search alerts reach the person who asked for them. One message per ad, however many alerts match.
create or replace function public.notify_matching_alerts() returns trigger language plpgsql security definer set search_path = public as $$
declare cat text;
begin
  if new.status <> 'active' or new.is_listed is false then return new; end if;
  select name into cat from categories where id = new.category_id;
  insert into notifications (user_id, title, body, type, link)
  select distinct on (a.user_id) a.user_id, 'New ad for "' || left(a.keyword, 60) || '"',
    left(new.title, 120) || coalesce(' in ' || nullif(new.county, ''), ''), 'alert', '/ads/' || new.slug
  from alerts a
  where a.is_active is not false and a.user_id <> new.user_id and btrim(a.keyword) <> ''
    and (a.category is null or a.category = cat)
    and (a.county is null or a.county = new.county)
    and not exists (
      select 1 from unnest(string_to_array(regexp_replace(lower(btrim(a.keyword)), '\s+', ' ', 'g'), ' ')) w
      where position(w in lower(concat_ws(' ', new.title, new.description, new.town, new.county))) = 0)
  order by a.user_id, a.created_at;
  return new;
end $$;
revoke execute on function public.notify_matching_alerts() from public, anon, authenticated;
drop trigger if exists trg_notify_matching_alerts on public.ads;
create trigger trg_notify_matching_alerts after insert on public.ads for each row execute function notify_matching_alerts();

-- 3. A message notification opens that chat, not just the list.
do $$ begin
  execute replace(pg_get_functiondef('public.notify_on_new_message'::regproc), '''/chats''', '''/chats?c='' || new.conversation_id');
end $$;

-- 4. "Delete my account" really deletes it. Payment records stay, without the name.
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if has_role(me, 'admin'::app_role) then raise exception 'Admin accounts cannot be deleted here'; end if;
  delete from digital_products where created_by = me;
  delete from directory_profiles where user_id = me;
  delete from events where user_id = me;
  delete from alert_requests where user_id = me;
  delete from category_suggestions where user_id = me;
  delete from auth.users where id = me;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 5. The download link of a paid product is only given to people who paid.
revoke select on public.digital_products from anon, authenticated;
do $$ declare cols text; begin
  select string_agg(quote_ident(column_name), ', ') into cols from information_schema.columns
  where table_schema = 'public' and table_name = 'digital_products' and column_name not in ('delivery_content', 'allowed_emails');
  execute 'grant select (' || cols || ') on public.digital_products to anon, authenticated';
end $$;

create or replace function public.product_delivery(p_product uuid) returns text language sql stable security definer set search_path = public as $$
  select d.delivery_content from digital_products d
  where d.id = p_product and (
    has_role(auth.uid(), 'admin'::app_role)
    or d.created_by = auth.uid()
    or (d.is_published and d.approval_status = 'approved'
      and (d.access_mode = 'public' or lower(auth.jwt() ->> 'email') in (select lower(btrim(e)) from unnest(d.allowed_emails) e))
      and (coalesce(d.price, 0) <= 0
        or exists (select 1 from payments p where p.product_id = d.id and p.user_id = auth.uid() and p.payment_status = 'completed'))))
$$;
revoke execute on function public.product_delivery(uuid) from public;
grant execute on function public.product_delivery(uuid) to anon, authenticated;

create or replace function public.admin_digital_products() returns setof digital_products language sql stable security definer set search_path = public as $$
  select * from digital_products where has_role(auth.uid(), 'admin'::app_role) order by sort_order, created_at desc
$$;
revoke execute on function public.admin_digital_products() from public, anon;
grant execute on function public.admin_digital_products() to authenticated;

-- 6. Self-made banner and campaign pages run for the number of days the buyer paid for.
do $$ declare src text := pg_get_functiondef('public.fulfil_payment'::regproc); fixed text; begin
  fixed := replace(src, 'else now() + interval ''30 days'' end, updated_at = now()',
    'else now() + make_interval(days => case
        when p.package_type <> ''banner_creation'' then 30
        when category in (''politician'', ''political'') then case when p.amount >= 5000 then 45 when p.amount >= 3000 then 21 else 7 end
        else case when p.amount >= 1000 then 30 when p.amount >= 750 then 14 else 7 end end) end, updated_at = now()');
  if fixed = src then raise exception 'fulfil_payment was not changed'; end if;
  execute fixed;
end $$;

-- 7. The join link of an online event is only for the host and people who reserved or bought a place.
do $$ declare cols text; begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns where table_schema = 'public' and table_name = 'events' and column_name <> 'virtual_link';
  revoke select on public.events from anon, authenticated;
  execute format('grant select (%s) on public.events to anon, authenticated', cols);
end $$;

-- p_place is the visitor's own booking or payment reference, for people without an account.
create or replace function public.event_link(p_event uuid, p_place text default null) returns text language sql stable security definer set search_path = public as $$
  select e.virtual_link from events e
  where e.id = p_event and (
    e.user_id = auth.uid()
    or has_role(auth.uid(), 'admin'::app_role)
    or exists (select 1 from event_rsvps r where r.event_id = e.id and r.status = 'confirmed' and (
      r.user_id = auth.uid() or r.id::text = p_place
      or exists (select 1 from payments p where p.id = r.payment_id and p.id::text = p_place))))
$$;
revoke execute on function public.event_link(uuid, text) from public;
grant execute on function public.event_link(uuid, text) to anon, authenticated;

create or replace function public.guard_event_rsvps() returns trigger language plpgsql set search_path = public as $$
declare e record;
begin
  if not is_browser_visitor() then return new; end if;
  select is_paid, ticket_price, capacity, attendee_count, coalesce(end_at, start_at + interval '6 hours') as over_at into e from events where id = new.event_id;
  if e.over_at < now() then raise exception 'This event is over'; end if;
  if e.is_paid and coalesce(e.ticket_price, 0) > 0 then raise exception 'This event needs a paid ticket'; end if;
  if e.capacity > 0 and coalesce(e.attendee_count, 0) >= e.capacity then raise exception 'This event is full'; end if;
  new.status := 'confirmed'; new.payment_id := null; new.ticket_type := 'free';
  if new.user_id is not null then new.user_id := auth.uid(); end if;
  return new;
end $$;

-- 8. The host's guest list updates while they watch it.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'event_rsvps') then
    alter publication supabase_realtime add table public.event_rsvps;
  end if;
end $$;

-- 9. Sellers of digital products hear when staff decide, and can remove what they posted.
create or replace function public.notify_product_decision() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is not null and new.approval_status is distinct from old.approval_status and new.approval_status in ('approved', 'rejected') then
    insert into notifications (user_id, title, body, type, link) values (
      new.created_by,
      case new.approval_status when 'approved' then 'Your product is live' else 'Your product was not approved' end,
      new.title, 'digital_product',
      case new.approval_status when 'approved' then '/digital-store/' || new.slug else '/my-listings' end);
  end if;
  return new;
end $$;
revoke execute on function public.notify_product_decision() from public, anon, authenticated;
drop trigger if exists trg_notify_product_decision on public.digital_products;
create trigger trg_notify_product_decision after update of approval_status on public.digital_products for each row execute function notify_product_decision();
drop policy if exists "Sellers can delete own digital products" on public.digital_products;
create policy "Sellers can delete own digital products" on public.digital_products for delete to authenticated using (auth.uid() = created_by);

-- 10. Real numbers only: listings count their views, and page visits no longer add invented views and likes.
create or replace function public.increment_directory_views(target_id uuid) returns void language sql security definer set search_path = public as $$
  update directory_profiles set views_count = coalesce(views_count, 0) + 1 where id = target_id and is_published
$$;
revoke execute on function public.increment_directory_views(uuid) from public;
grant execute on function public.increment_directory_views(uuid) to anon, authenticated;
revoke execute on function public.bump_ad_engagement(uuid), public.bump_banner_engagement(uuid), public.bump_event_engagement(uuid) from public, anon, authenticated;

-- 11. A banner or campaign page comes down when the days that were paid for are over.
alter policy "Anyone can view active campaign display data" on public.banner_campaigns
  using (status = 'active' and is_hidden_by_report = false and (ends_at is null or ends_at > now()));
do $$ declare src text := pg_get_functiondef('public.fulfil_payment'::regproc); fixed text; begin
  fixed := replace(src, 'update banner_campaigns set status = ''active'', payment_id = p.id, starts_at = now()
      where id = p.banner_id and package_type = ''politician_profile_boost'';', 'update banner_campaigns set status = ''active'', payment_id = p.id, starts_at = now(), ends_at = promoted_until
      where id = p.banner_id and package_type = ''politician_profile_boost'';');
  if fixed = src then raise exception 'fulfil_payment was not changed'; end if;
  execute fixed;
end $$;
