create extension if not exists vector;

create table if not exists public.lawyer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null,
  rba_number text not null,
  email text not null,
  phone text,
  district text,
  specialties text[] not null default '{}',
  languages text[] not null default '{}',
  bio text,
  experience_years integer not null default 0,
  cv_text text,
  cv_embedding vector(768),
  cv_file_name text,
  linkedin_url text,
  accepting_leads boolean not null default true,
  rating numeric(3, 2) not null default 5.00,
  total_cases integer not null default 0,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'DENIED')),
  review_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lawyer_profiles
  add column if not exists accepting_leads boolean not null default true;

alter table public.lawyer_profiles
  add column if not exists cv_text text,
  add column if not exists cv_embedding vector(768),
  add column if not exists rating numeric(3, 2) not null default 5.00,
  add column if not exists total_cases integer not null default 0;

alter table public.lawyer_profiles
  add column if not exists linkedin_url text;

alter table public.lawyer_profiles enable row level security;

create policy "Lawyers can view their own application"
  on public.lawyer_profiles for select
  using (auth.uid() = user_id);

create policy "Lawyers can create their own application"
  on public.lawyer_profiles for insert
  with check (auth.uid() = user_id and status = 'PENDING');

create policy "Lawyers can update their own pending application"
  on public.lawyer_profiles for update
  using (auth.uid() = user_id and status = 'PENDING')
  with check (auth.uid() = user_id and status = 'PENDING');

create policy "Lawyers can update their own approved profile"
  on public.lawyer_profiles for update
  using (auth.uid() = user_id and status = 'APPROVED')
  with check (auth.uid() = user_id and status = 'APPROVED');

create policy "Lawyers can update their own denied profile"
  on public.lawyer_profiles for update
  using (auth.uid() = user_id and status = 'DENIED')
  with check (auth.uid() = user_id and status = 'DENIED');

create policy "Admins can review lawyer applications"
  on public.lawyer_profiles for all
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

create index if not exists lawyer_profiles_status_idx on public.lawyer_profiles(status);
create index if not exists lawyer_profiles_created_at_idx on public.lawyer_profiles(created_at desc);