-- Zenith / Daily Activity Tracker — Supabase Schema
-- Run this in your Supabase SQL Editor

-- 1. Profiles
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  avatar_url text,
  goals text[] default '{}',
  targets jsonb default '{}',
  created_at timestamp with time zone default now()
);

-- 2. Activities
create table if not exists activities (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  name text not null,
  icon text default 'Dumbbell',
  type text check (type in ('checkbox', 'slider')) default 'checkbox',
  active boolean default true,
  slider_min numeric default 0,
  slider_max numeric default 10,
  created_at timestamp with time zone default now()
);

-- 3. Daily Logs
create table if not exists daily_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  wake_time text,
  sleep_time text,
  productivity numeric default 0,
  completed_activities text[] default '{}',
  slider_values jsonb default '{}',
  points_earned integer default 0,
  completed_count integer default 0,
  total_activities integer default 0,
  created_at timestamp with time zone default now(),
  unique(user_id, date)
);

-- 4. RLS
alter table profiles enable row level security;
alter table activities enable row level security;
alter table daily_logs enable row level security;

-- Profiles: all can read (leaderboard), only self can write
create policy "profiles_read" on profiles for select using (true);
create policy "profiles_insert" on profiles for insert with check (auth.uid() = id);
create policy "profiles_update" on profiles for update using (auth.uid() = id);

-- Activities: only self
create policy "activities_read" on activities for select using (auth.uid() = user_id);
create policy "activities_insert" on activities for insert with check (auth.uid() = user_id);
create policy "activities_update" on activities for update using (auth.uid() = user_id);
create policy "activities_delete" on activities for delete using (auth.uid() = user_id);

-- Daily logs: all can read (leaderboard), only self can write
create policy "logs_read" on daily_logs for select using (true);
create policy "logs_insert" on daily_logs for insert with check (auth.uid() = user_id);
create policy "logs_update" on daily_logs for update using (auth.uid() = user_id);
create policy "logs_delete" on daily_logs for delete using (auth.uid() = user_id);
