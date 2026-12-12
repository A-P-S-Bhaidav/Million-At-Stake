-- ============================================================================
-- Million At Stake (MAS '27) — Supabase Postgres, Realtime & Storage Schema
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Startup Registrations Table
create table if not exists public.mas_registrations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  startup_name text not null,
  category text not null,
  founding_year integer not null check (founding_year >= 1900 and founding_year <= 2100),
  startup_summary text not null,
  competitors text default '',
  previous_funding text not null,
  website_link text default '',
  pitch_deck_type text not null default 'drive_link' check (pitch_deck_type in ('drive_link', 'file_upload')),
  pitch_deck_url text not null,
  pitch_deck_filename text default '',
  based_out_of text not null,
  source text not null default 'web_form' check (source in ('web_form', 'csv_import', 'xlsx_import', 'google_sheet')),
  created_at timestamptz not null default now()
);

create index if not exists idx_mas_registrations_created_at
  on public.mas_registrations (created_at desc);

create index if not exists idx_mas_registrations_category
  on public.mas_registrations (category);

create index if not exists idx_mas_registrations_founding_year
  on public.mas_registrations (founding_year);

-- 2. Row-Level Security Policies
alter table public.mas_registrations enable row level security;

drop policy if exists "Allow public startup registration insert" on public.mas_registrations;
create policy "Allow public startup registration insert"
  on public.mas_registrations
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow admin portal read registrations" on public.mas_registrations;
create policy "Allow admin portal read registrations"
  on public.mas_registrations
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow admin portal delete registrations" on public.mas_registrations;
create policy "Allow admin portal delete registrations"
  on public.mas_registrations
  for delete
  to anon, authenticated
  using (true);

-- 3. Enable Live Realtime Broadcasts for Admin Portal
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'mas_registrations'
  ) then
    alter publication supabase_realtime add table public.mas_registrations;
  end if;
end $$;

-- 4. Create Pitch Decks Storage Bucket (up to 25 MB per document)
insert into storage.buckets (id, name, public, file_size_limit)
values ('pitch-decks', 'pitch-decks', true, 26214400)
on conflict (id) do update
  set public = true,
      file_size_limit = 26214400;

drop policy if exists "Allow public pitch deck uploads" on storage.objects;
create policy "Allow public pitch deck uploads"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'pitch-decks');

drop policy if exists "Allow public pitch deck reads" on storage.objects;
create policy "Allow public pitch deck reads"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'pitch-decks');
