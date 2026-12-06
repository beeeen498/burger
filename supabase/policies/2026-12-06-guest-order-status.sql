-- Review item #38: guests can't read orders (RLS), so their order tracker never moved.
-- This function returns only the status of one order, to whoever knows its id
-- (a random UUID that only the customer has). Run in Supabase → SQL Editor.
-- Undo: drop function public.get_order_status(uuid);
create or replace function public.get_order_status(order_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$ select status from orders where id = order_id $$;

revoke all on function public.get_order_status(uuid) from public;
grant execute on function public.get_order_status(uuid) to anon, authenticated;
