-- Kinora Phase 1 & 2 PostgreSQL + pgvector Schema (Supabase Ready)
-- Derived from docs/SA_System_Design_Specification.md

create extension if not exists vector;
create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null,
  avatar_url text,
  country_code text not null default 'TH',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references public.users(id) on delete cascade,
  preferred_media_types jsonb not null default '[]'::jsonb,
  preferred_genres jsonb not null default '[]'::jsonb,
  subscribed_provider_ids jsonb not null default '[]'::jsonb,
  taste_embedding vector(384),
  taste_updated_at timestamptz not null default now()
);

create table if not exists public.media_items (
  id uuid primary key default gen_random_uuid(),
  media_type text not null, -- movie | series | anime_series | anime_movie
  tmdb_id integer unique,
  anilist_id integer unique,
  mal_id integer,
  title_en text not null,
  title_th text,
  title_original text,
  synopsis_th text,
  synopsis_en text,
  release_year integer,
  runtime_minutes integer,
  episode_count integer,
  rating_score real default 0,
  rating_votes integer default 0,
  genres jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  poster_url text,
  backdrop_url text,
  youtube_trailer_id text,
  content_embedding vector(384),
  synced_at timestamptz not null default now()
);

create table if not exists public.media_streaming_providers (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media_items(id) on delete cascade,
  country_code text not null default 'TH',
  provider_id text not null,
  provider_name text not null,
  monetization_type text not null default 'subscription',
  watch_url text not null,
  source_type text not null default 'api_sync', -- api_sync | community_verified | search_fallback
  verified_at timestamptz not null default now(),
  unique (media_id, country_code, provider_id)
);

create table if not exists public.user_media_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  media_id uuid not null references public.media_items(id) on delete cascade,
  status text not null default 'unseen', -- unseen | watchlist | watched | not_interested
  is_favorite boolean not null default false,
  is_liked boolean not null default false,
  user_rating integer,
  feedback_prompted boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, media_id)
);

create table if not exists public.user_signal_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  media_id uuid not null references public.media_items(id) on delete cascade,
  event_type text not null,
  weight real not null,
  trailer_watch_seconds integer default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.random_spin_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  media_id uuid not null references public.media_items(id) on delete cascade,
  applied_filters jsonb not null default '{}'::jsonb,
  outcome_action text,
  spun_at timestamptz not null default now()
);

create table if not exists public.provider_community_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  media_id uuid not null references public.media_items(id) on delete cascade,
  provider_name text not null,
  reported_url text not null,
  upvotes integer not null default 1,
  review_status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- Indexes for < 300ms randomizer queries
create index if not exists idx_media_items_type_year_rating on public.media_items (media_type, release_year, rating_score desc);
create index if not exists idx_providers_country_provider on public.media_streaming_providers (country_code, provider_id);
create index if not exists idx_interactions_user_status on public.user_media_interactions (user_id, status);
create index if not exists idx_signals_user_created on public.user_signal_events (user_id, created_at desc);
