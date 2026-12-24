-- Run in the Supabase SQL Editor after the ems-employees and ems-users tables exist.
-- This replaces the broad anonymous CRUD policies from the README.

-- Helper: determine whether the currently authenticated email has an admin record.
-- The function is SECURITY DEFINER to avoid recursive RLS evaluation on ems-users.
create or replace function public.is_ems_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public."ems-users" u
    where lower(u.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and u.is_admin = true
  );
$$;

revoke all on function public.is_ems_admin() from public;
grant execute on function public.is_ems_admin() to authenticated;

alter table public."ems-employees" enable row level security;
alter table public."ems-users" enable row level security;

-- Remove the permissive sample policies from the README.
drop policy if exists "Allow public read on ems-employees" on public."ems-employees";
drop policy if exists "Allow public insert on ems-employees" on public."ems-employees";
drop policy if exists "Allow public update on ems-employees" on public."ems-employees";
drop policy if exists "Allow public delete on ems-employees" on public."ems-employees";
drop policy if exists "Allow public read on ems-users" on public."ems-users";
drop policy if exists "Allow public insert on ems-users" on public."ems-users";
drop policy if exists "Allow public update on ems-users" on public."ems-users";
drop policy if exists "Allow public delete on ems-users" on public."ems-users";

-- Clean up policies from a previous run of this script.
drop policy if exists "Authenticated users can read employees" on public."ems-employees";
drop policy if exists "Admins can insert employees" on public."ems-employees";
drop policy if exists "Admins can update employees" on public."ems-employees";
drop policy if exists "Admins can delete employees" on public."ems-employees";
drop policy if exists "Users can read own profile or admins can read all" on public."ems-users";
drop policy if exists "Admins can insert users" on public."ems-users";
drop policy if exists "Admins can update users" on public."ems-users";
drop policy if exists "Admins can delete users" on public."ems-users";

-- Employees: authenticated users may read employee records; only admins may mutate.
-- NOTE: RLS is row-level. For true field-level privacy of email/phone, expose a
-- redacted RPC/view to non-admins and revoke direct table SELECT; see README security note.
create policy "Authenticated users can read employees"
  on public."ems-employees" for select to authenticated
  using (auth.uid() is not null);
create policy "Admins can insert employees"
  on public."ems-employees" for insert to authenticated
  with check (public.is_ems_admin());
create policy "Admins can update employees"
  on public."ems-employees" for update to authenticated
  using (public.is_ems_admin()) with check (public.is_ems_admin());
create policy "Admins can delete employees"
  on public."ems-employees" for delete to authenticated
  using (public.is_ems_admin());

-- Users: a signed-in user may read only their own profile; admins may read all.
-- Only admins may create, change, or delete role records.
create policy "Users can read own profile or admins can read all"
  on public."ems-users" for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.is_ems_admin());
create policy "Admins can insert users"
  on public."ems-users" for insert to authenticated
  with check (public.is_ems_admin());
create policy "Admins can update users"
  on public."ems-users" for update to authenticated
  using (public.is_ems_admin()) with check (public.is_ems_admin());
create policy "Admins can delete users"
  on public."ems-users" for delete to authenticated
  using (public.is_ems_admin());

-- No anon policy is defined. Anonymous requests are denied by RLS.
notify pgrst, 'reload schema';
