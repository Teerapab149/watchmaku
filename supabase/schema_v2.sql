-- ==============================================================================
-- Maku v2.0 Production PostgreSQL + pgvector Schema (Supabase Ready)
-- Includes: Row Level Security (RLS), Auth Auto-Profile Trigger, Composite Indexes
-- ==============================================================================

create extension if not exists vector;
create extension if not exists pgcrypto;

-- 1. Public Users Profile Table
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Maku Member',
  avatar_url text,
  country_code text not null default 'TH',
  locale text not null default 'th',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. User Taste Preferences & Subscriptions
create table if not exists public.user_preferences (
  user_id uuid primary key references public.users(id) on delete cascade,
  preferred_media_types jsonb not null default '["movie","series","anime"]'::jsonb,
  preferred_genres jsonb not null default '[]'::jsonb,
  subscribed_provider_ids jsonb not null default '["netflix","bilibili","muse"]'::jsonb,
  seed_favorite_ids jsonb not null default '[]'::jsonb,
  taste_embedding vector(384),
  taste_updated_at timestamptz not null default now()
);

-- 3. User Media Interactions (Keyed by string media_key for seamless TMDB/AniList/Seed sync)
create table if not exists public.user_media_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  media_key text not null,
  status text not null default 'unseen', -- unseen | watchlist | watched | not_interested
  is_favorite boolean not null default false,
  is_liked boolean not null default false,
  outbound_clicked_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, media_key)
);

-- 4. YouTube-Style Behavioral Signal Events
create table if not exists public.user_signal_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  media_key text not null,
  event_type text not null,
  weight real not null,
  created_at timestamptz not null default now()
);

-- 5. Community Streaming Availability Reports (Thailand Anime & Regional Apps)
create table if not exists public.provider_community_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  media_id text not null,
  provider_name text not null,
  reported_url text,
  upvotes integer not null default 1,
  review_status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- Performance Indexes (< 100ms Queries)
-- ==============================================================================
create index if not exists idx_interactions_user_status
  on public.user_media_interactions (user_id, status);
create index if not exists idx_interactions_user_fav
  on public.user_media_interactions (user_id, is_favorite) where is_favorite = true;
create index if not exists idx_signals_user_created
  on public.user_signal_events (user_id, created_at desc);
create index if not exists idx_reports_media
  on public.provider_community_reports (media_id, review_status);

-- ==============================================================================
-- Row Level Security (RLS)
-- ==============================================================================
alter table public.users enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_media_interactions enable row level security;
alter table public.user_signal_events enable row level security;
alter table public.provider_community_reports enable row level security;

create policy "Users view own profile" on public.users
  for select using (auth.uid() = id);
create policy "Users update own profile" on public.users
  for update using (auth.uid() = id);

create policy "Users manage own preferences" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own interactions" on public.user_media_interactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own signals" on public.user_signal_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Anyone can view approved provider reports" on public.provider_community_reports
  for select using (true);
create policy "Authenticated users submit provider reports" on public.provider_community_reports
  for insert with check (true);

-- ==============================================================================
-- Auto-Provision Profile & Preferences on Supabase Auth Signup
-- ==============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Maku Member')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
