-- Review item #37: only the admin may change orders, menu, settings and challenge.
-- Before: any logged-in user (customers too) could. Run in Supabase → SQL Editor.
-- Undo: 2026-12-06-admin-only-writes.undo.sql
begin;

-- One place that says who the admin is
create or replace function public.is_admin() returns boolean
language sql stable
as $$ select coalesce(auth.jwt() ->> 'email', '') = 'bigboss@smashd.com' $$;

-- orders
drop policy "Authenticated users can update orders" on orders;
drop policy "Authenticated users can delete orders" on orders;
create policy "Admin can update orders" on orders for update using (public.is_admin()) with check (public.is_admin());
create policy "Admin can delete orders" on orders for delete using (public.is_admin());

-- menu_items
drop policy "Authenticated users can insert menu items" on menu_items;
drop policy "Authenticated users can update menu items" on menu_items;
drop policy "Authenticated users can delete menu items" on menu_items;
create policy "Admin can insert menu items" on menu_items for insert with check (public.is_admin());
create policy "Admin can update menu items" on menu_items for update using (public.is_admin()) with check (public.is_admin());
create policy "Admin can delete menu items" on menu_items for delete using (public.is_admin());

-- restaurant_settings
drop policy "Authenticated users can update restaurant settings" on restaurant_settings;
create policy "Admin can update restaurant settings" on restaurant_settings for update using (public.is_admin()) with check (public.is_admin());

-- challenge
drop policy "Authenticated users can update challenge" on challenge;
create policy "Admin can update challenge" on challenge for update using (public.is_admin()) with check (public.is_admin());

commit;
