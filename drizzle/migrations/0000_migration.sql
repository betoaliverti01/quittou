
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  name text not null default '',
  nickname text,
  email text,
  photo_url text,
  color text not null default 'avatar-a',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nosso espaço',
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.households to authenticated;
grant all on public.households to service_role;
alter table public.households enable row level security;

create table public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'member' check (role in ('owner','member')),
  status text not null default 'active' check (status in ('pending','active','removed')),
  joined_at timestamptz not null default now(),
  unique (household_id, user_id)
);
grant select on public.household_members to authenticated;
grant all on public.household_members to service_role;
alter table public.household_members enable row level security;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  invited_by uuid not null,
  token text not null unique,
  code text not null,
  status text not null default 'pending' check (status in ('pending','accepted','expired','cancelled')),
  expires_at timestamptz not null default now() + interval '48 hours',
  created_at timestamptz not null default now(),
  accepted_by uuid,
  accepted_at timestamptz
);
grant select on public.invitations to authenticated;
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  icon text not null default 'Shapes',
  tone int not null default 1,
  strategic_group text not null default 'Sem grupo' check (strategic_group in ('Necessidades','Desejos','Futuro','Sem grupo')),
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  owner_user_id uuid,
  name text not null,
  bank text not null default '',
  brand text not null default 'Visa',
  last_four text not null default '',
  credit_limit numeric(12,2) not null default 0,
  closing_day int not null default 1,
  due_day int not null default 10,
  color text not null default 'card-green',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.cards to authenticated;
grant all on public.cards to service_role;
alter table public.cards enable row level security;

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null default auth.uid(),
  responsible_user_id uuid,
  group_id uuid not null default gen_random_uuid(),
  title text not null,
  kind text not null default 'Conta a pagar',
  amount numeric(12,2) not null check (amount >= 0),
  category_id uuid references public.categories(id) on delete set null,
  due_date date not null,
  payment_method text not null default 'Pix',
  status text not null default 'pending' check (status in ('pending','paid')),
  paid_at timestamptz,
  recurrence text not null default 'Nenhuma',
  installment_n int,
  installment_of int,
  card_id uuid references public.cards(id) on delete set null,
  sub_status text,
  notes text,
  reminder text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.debts to authenticated;
grant all on public.debts to service_role;
alter table public.debts enable row level security;
create index on public.debts (household_id, due_date);

create table public.debt_allocations (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  user_id uuid not null,
  amount numeric(12,2) not null,
  percentage numeric(5,2)
);
grant select, insert, update, delete on public.debt_allocations to authenticated;
grant all on public.debt_allocations to service_role;
alter table public.debt_allocations enable row level security;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  owner_user_id uuid,
  name text not null,
  amount numeric(12,2) not null default 0,
  frequency text not null default 'Mensal',
  next_charge date,
  category_id uuid references public.categories(id) on delete set null,
  card_id uuid references public.cards(id) on delete set null,
  status text not null default 'Ativa',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  type text not null default 'read',
  title text not null default '',
  message text,
  related_entity text,
  related_id text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;

create or replace function public.is_member(_hh uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from household_members where household_id = _hh and user_id = auth.uid() and status = 'active')
$$;

create or replace function public.shares_household(_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from household_members a join household_members b on a.household_id = b.household_id
    where a.user_id = auth.uid() and a.status = 'active' and b.user_id = _user and b.status = 'active')
$$;

create policy "own or shared profile readable" on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.shares_household(user_id));
create policy "insert own profile" on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy "update own profile" on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "members read household" on public.households for select to authenticated using (public.is_member(id));
create policy "members rename household" on public.households for update to authenticated using (public.is_member(id));

create policy "members read memberships" on public.household_members for select to authenticated
  using (user_id = auth.uid() or public.is_member(household_id));

create policy "members read invitations" on public.invitations for select to authenticated using (public.is_member(household_id));

create policy "members categories" on public.categories for all to authenticated using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "members cards" on public.cards for all to authenticated using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "members debts" on public.debts for all to authenticated using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "members subscriptions" on public.subscriptions for all to authenticated using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "members allocations" on public.debt_allocations for all to authenticated
  using (exists (select 1 from public.debts d where d.id = debt_id and public.is_member(d.household_id)))
  with check (exists (select 1 from public.debts d where d.id = debt_id and public.is_member(d.household_id)));
create policy "own notifications" on public.notifications for all to authenticated
  using (user_id = auth.uid() and public.is_member(household_id)) with check (user_id = auth.uid() and public.is_member(household_id));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_profiles before update on public.profiles for each row execute function public.touch_updated_at();
create trigger t_households before update on public.households for each row execute function public.touch_updated_at();
create trigger t_debts before update on public.debts for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, name, nickname, email, color)
  values (new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name',''), nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)),
    nullif(new.raw_user_meta_data->>'nickname',''),
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'color',''), 'avatar-a'))
  on conflict (user_id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.create_household(_name text default 'Nosso espaço') returns uuid
language plpgsql security definer set search_path = public as $$
declare hh uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select household_id into hh from household_members where user_id = auth.uid() and status = 'active' limit 1;
  if hh is not null then return hh; end if;
  insert into households (name, created_by) values (coalesce(nullif(_name,''),'Nosso espaço'), auth.uid()) returning id into hh;
  insert into household_members (household_id, user_id, role, status) values (hh, auth.uid(), 'owner', 'active');
  insert into categories (household_id, name, icon, tone, strategic_group, created_by) values
    (hh,'Moradia','House',2,'Necessidades',auth.uid()), (hh,'Alimentação','Utensils',4,'Necessidades',auth.uid()),
    (hh,'Contas','Receipt',1,'Necessidades',auth.uid()), (hh,'Saúde','HeartPulse',1,'Necessidades',auth.uid()),
    (hh,'Transporte','Car',2,'Necessidades',auth.uid()), (hh,'Cartões','CreditCard',3,'Desejos',auth.uid()),
    (hh,'Assinaturas','Repeat',5,'Desejos',auth.uid()), (hh,'Compras','ShoppingBag',1,'Desejos',auth.uid()),
    (hh,'Outros','Shapes',3,'Desejos',auth.uid()), (hh,'Empréstimos','HandCoins',0,'Futuro',auth.uid());
  return hh;
end $$;

create or replace function public.create_invite() returns table(token text, code text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare hh uuid; t text; c text; e timestamptz;
begin
  select m.household_id into hh from household_members m where m.user_id = auth.uid() and m.status = 'active' limit 1;
  if hh is null then raise exception 'no household'; end if;
  if (select count(*) from household_members m where m.household_id = hh and m.status = 'active') >= 2 then raise exception 'household full'; end if;
  update invitations i set status = 'cancelled' where i.household_id = hh and i.status = 'pending';
  t := encode(extensions.gen_random_bytes(18), 'hex');
  c := upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));
  insert into invitations (household_id, invited_by, token, code) values (hh, auth.uid(), t, c) returning invitations.expires_at into e;
  return query select t, c, e;
end $$;

create or replace function public.cancel_invite() returns void
language plpgsql security definer set search_path = public as $$
begin
  update invitations set status = 'cancelled'
  where status = 'pending' and household_id in (select household_id from household_members where user_id = auth.uid() and status = 'active');
end $$;

create or replace function public.invite_preview(_token text) returns table(inviter_name text, inviter_photo text, inviter_color text, status text)
language sql stable security definer set search_path = public as $$
  select coalesce(p.nickname, p.name), p.photo_url, p.color,
    case when i.status = 'pending' and i.expires_at < now() then 'expired' else i.status end
  from invitations i left join profiles p on p.user_id = i.invited_by
  where i.token = _token or upper(i.code) = upper(_token)
  order by i.created_at desc limit 1
$$;

create or replace function public.accept_invite(_token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invitations; cur uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into inv from invitations where (token = _token or upper(code) = upper(_token)) order by created_at desc limit 1 for update;
  if inv.id is null then raise exception 'invite not found'; end if;
  if inv.status <> 'pending' then raise exception 'invite not pending'; end if;
  if inv.expires_at < now() then update invitations set status = 'expired' where id = inv.id; raise exception 'invite expired'; end if;
  select household_id into cur from household_members where user_id = auth.uid() and status = 'active' limit 1;
  if cur = inv.household_id then return cur; end if;
  if cur is not null then
    if exists (select 1 from debts where household_id = cur) then raise exception 'already in a household'; end if;
    update household_members set status = 'removed' where user_id = auth.uid() and household_id = cur;
  end if;
  if (select count(*) from household_members where household_id = inv.household_id and status = 'active') >= 2 then raise exception 'household full'; end if;
  insert into household_members (household_id, user_id, role, status) values (inv.household_id, auth.uid(), 'member', 'active')
    on conflict (household_id, user_id) do update set status = 'active', joined_at = now();
  update invitations set status = 'accepted', accepted_by = auth.uid(), accepted_at = now() where id = inv.id;
  return inv.household_id;
end $$;

create or replace function public.leave_household() returns void
language plpgsql security definer set search_path = public as $$
begin
  update household_members set status = 'removed' where user_id = auth.uid() and status = 'active';
end $$;

create or replace function public.remove_member(_user uuid, _transfer boolean) returns void
language plpgsql security definer set search_path = public as $$
declare hh uuid;
begin
  select household_id into hh from household_members where user_id = auth.uid() and status = 'active' and role = 'owner' limit 1;
  if hh is null then raise exception 'only owner'; end if;
  if _user = auth.uid() then raise exception 'cannot remove self'; end if;
  update debts set responsible_user_id = case when _transfer then auth.uid() else null end where household_id = hh and responsible_user_id = _user;
  update household_members set status = 'removed' where household_id = hh and user_id = _user;
end $$;

revoke execute on function public.create_household(text), public.create_invite(), public.cancel_invite(), public.accept_invite(text), public.leave_household(), public.remove_member(uuid, boolean) from public, anon;
grant execute on function public.create_household(text), public.create_invite(), public.cancel_invite(), public.accept_invite(text), public.leave_household(), public.remove_member(uuid, boolean) to authenticated;
grant execute on function public.invite_preview(text) to anon, authenticated;

create policy "avatar read shared" on storage.objects for select to authenticated using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.shares_household(((storage.foldername(name))[1])::uuid)));
create policy "avatar upload own" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar update own" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar delete own" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

alter publication supabase_realtime add table public.debts, public.categories, public.cards, public.profiles, public.household_members;
