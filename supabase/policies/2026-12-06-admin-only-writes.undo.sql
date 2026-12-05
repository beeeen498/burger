-- Undo of 2026-12-06-admin-only-writes.sql: puts back the old rules exactly as they were
-- (any logged-in user may change these tables). Only for an emergency.
-- Run the proxy.ts undo first if it was deployed: it uses is_admin().
begin;

drop policy "Admin can update orders" on orders;
drop policy "Admin can delete orders" on orders;
create policy "Authenticated users can update orders" on orders for update using (auth.role() = 'authenticated');
create policy "Authenticated users can delete orders" on orders for delete using (auth.role() = 'authenticated');

drop policy "Admin can insert menu items" on menu_items;
drop policy "Admin can update menu items" on menu_items;
drop policy "Admin can delete menu items" on menu_items;
create policy "Authenticated users can insert menu items" on menu_items for insert with check (auth.role() = 'authenticated');
create policy "Authenticated users can update menu items" on menu_items for update using (auth.role() = 'authenticated');
create policy "Authenticated users can delete menu items" on menu_items for delete using (auth.role() = 'authenticated');

drop policy "Admin can update restaurant settings" on restaurant_settings;
create policy "Authenticated users can update restaurant settings" on restaurant_settings for update using (auth.role() = 'authenticated');

drop policy "Admin can update challenge" on challenge;
create policy "Authenticated users can update challenge" on challenge for update using (auth.role() = 'authenticated');

drop function public.is_admin();

commit;
