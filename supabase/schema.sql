-- ============================================================
-- GrassFi — Supabase Schema
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor)
-- ============================================================

-- ── Extensions ────────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ── Clean slate (idempotent re-runs) ──────────────────────────
drop table if exists heatmap_points  cascade;
drop table if exists gang_stakes     cascade;
drop table if exists streaks         cascade;
drop table if exists proofs          cascade;
drop table if exists users           cascade;

-- ============================================================
-- TABLES
-- ============================================================

-- ── users ─────────────────────────────────────────────────────
create table users (
  id               uuid primary key default uuid_generate_v4(),
  wallet_address   text unique not null,        -- lowercase starknet address
  stark_name       text,                        -- .stark name if resolved
  total_yield_earned numeric default 0 not null check (total_yield_earned >= 0),
  created_at       timestamptz default now() not null
);

comment on table users is 'One row per connected Starknet wallet.';
comment on column users.wallet_address is 'Always stored as lowercase hex.';

-- ── proofs ────────────────────────────────────────────────────
create table proofs (
  id             uuid primary key default uuid_generate_v4(),
  user_id        uuid not null references users(id) on delete cascade,
  photo_url      text not null,                 -- Supabase Storage public URL
  lat            numeric not null,
  lng            numeric not null,
  ai_validated   boolean,                       -- null = pending
  ai_confidence  numeric check (ai_confidence between 0 and 1),
  ai_reason      text,                          -- one sentence from Claude
  yield_earned   numeric default 0 not null check (yield_earned >= 0),
  submitted_at   timestamptz default now() not null
);

comment on table proofs is 'Each grass-touch proof submission.';

-- ── streaks ───────────────────────────────────────────────────
create table streaks (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid unique not null references users(id) on delete cascade,
  current_streak   integer default 0 not null check (current_streak >= 0),
  longest_streak   integer default 0 not null check (longest_streak >= 0),
  last_proof_date  date,                        -- UTC date of last accepted proof
  multiplier       numeric default 1.0 not null check (multiplier >= 1.0),
  updated_at       timestamptz default now() not null
);

comment on table streaks is 'One row per user; upserted after each valid proof.';

-- ── gang_stakes ───────────────────────────────────────────────
create table gang_stakes (
  id                  uuid primary key default uuid_generate_v4(),
  staker_id           uuid not null references users(id) on delete cascade,
  target_id           uuid not null references users(id) on delete cascade,
  amount_strk         numeric not null check (amount_strk > 0),
  target_streak_days  integer not null check (target_streak_days > 0),
  resolved            boolean default false not null,
  staker_won          boolean,                  -- null until resolved
  created_at          timestamptz default now() not null,
  -- prevent self-bets
  constraint gang_stakes_no_self_bet check (staker_id <> target_id)
);

comment on table gang_stakes is 'Bet on a friend hitting a streak milestone.';

-- ── heatmap_points ────────────────────────────────────────────
create table heatmap_points (
  id         uuid primary key default uuid_generate_v4(),
  lat        numeric not null,
  lng        numeric not null,
  created_at timestamptz default now() not null
);

comment on table heatmap_points is 'Anonymised GPS points for the live world heatmap.';

-- ============================================================
-- INDEXES
-- ============================================================

create index idx_proofs_user_id       on proofs(user_id);
create index idx_proofs_submitted_at  on proofs(submitted_at desc);
create index idx_proofs_ai_validated  on proofs(ai_validated);

create index idx_streaks_user_id      on streaks(user_id);
create index idx_streaks_multiplier   on streaks(multiplier desc);
create index idx_streaks_current      on streaks(current_streak desc);

create index idx_gang_stakes_staker   on gang_stakes(staker_id);
create index idx_gang_stakes_target   on gang_stakes(target_id);
create index idx_gang_stakes_resolved on gang_stakes(resolved);

create index idx_heatmap_created_at   on heatmap_points(created_at desc);
-- bounding-box queries for map viewport
create index idx_heatmap_lat_lng      on heatmap_points(lat, lng);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table users         enable row level security;
alter table proofs        enable row level security;
alter table streaks       enable row level security;
alter table gang_stakes   enable row level security;
alter table heatmap_points enable row level security;

-- ── Helper: get wallet address from JWT claim ──────────────────
-- Edge Functions sign JWTs with wallet_address in the sub claim.
-- The client sets wallet_address in app_metadata via the edge fn.
create or replace function auth.wallet_address()
returns text language sql stable as $$
  select nullif(
    current_setting('request.jwt.claims', true)::json->>'wallet_address',
    ''
  )
$$;

-- ── users policies ────────────────────────────────────────────
-- Anyone can read public user profiles
create policy "users: public read"
  on users for select
  using (true);

-- Only the wallet owner can upsert their own row
create policy "users: self insert"
  on users for insert
  with check (wallet_address = auth.wallet_address());

create policy "users: self update"
  on users for update
  using (wallet_address = auth.wallet_address())
  with check (wallet_address = auth.wallet_address());

-- ── proofs policies ───────────────────────────────────────────
-- Validated proofs are public (for leaderboard / social)
create policy "proofs: public read validated"
  on proofs for select
  using (ai_validated = true);

-- Owner can see all their own proofs (including pending)
create policy "proofs: owner read all"
  on proofs for select
  using (
    user_id = (select id from users where wallet_address = auth.wallet_address())
  );

-- Insert only via edge function (service role key) — block direct client inserts
create policy "proofs: no direct insert"
  on proofs for insert
  with check (false);

-- Edge functions use service_role which bypasses RLS entirely

-- ── streaks policies ──────────────────────────────────────────
-- Public leaderboard read
create policy "streaks: public read"
  on streaks for select
  using (true);

-- Only edge functions (service_role) may write streaks
create policy "streaks: no direct write"
  on streaks for insert
  with check (false);

create policy "streaks: no direct update"
  on streaks for update
  using (false);

-- ── gang_stakes policies ──────────────────────────────────────
-- Anyone can read gang stakes (social transparency)
create policy "gang_stakes: public read"
  on gang_stakes for select
  using (true);

-- Staker can create their own stakes
create policy "gang_stakes: staker insert"
  on gang_stakes for insert
  with check (
    staker_id = (select id from users where wallet_address = auth.wallet_address())
  );

-- Only edge functions resolve stakes
create policy "gang_stakes: no direct resolve"
  on gang_stakes for update
  using (false);

-- ── heatmap_points policies ───────────────────────────────────
-- Fully public (anonymous GPS points only)
create policy "heatmap: public read"
  on heatmap_points for select
  using (true);

-- Only edge functions insert heatmap points
create policy "heatmap: no direct insert"
  on heatmap_points for insert
  with check (false);

-- ============================================================
-- REALTIME
-- ============================================================

-- Enable realtime publications for live leaderboard + heatmap
alter publication supabase_realtime add table streaks;
alter publication supabase_realtime add table heatmap_points;
alter publication supabase_realtime add table proofs;

-- ============================================================
-- STORAGE BUCKET
-- ============================================================

-- Run this block separately in SQL editor if the storage schema
-- isn't available; or use the Supabase dashboard Storage UI.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'proof-photos',
  'proof-photos',
  true,                           -- public bucket (CDN URLs work without auth)
  5242880,                        -- 5 MB max per photo
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do nothing;

-- Storage RLS: users can upload to their own folder only
-- Path pattern: proof-photos/{wallet_address}/{filename}
create policy "storage: owner upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'proof-photos' and
    (storage.foldername(name))[1] = auth.wallet_address()
  );

-- Public read for all proof photos (CDN)
create policy "storage: public read"
  on storage.objects for select
  using (bucket_id = 'proof-photos');

-- Owner can delete their own photos
create policy "storage: owner delete"
  on storage.objects for delete
  using (
    bucket_id = 'proof-photos' and
    (storage.foldername(name))[1] = auth.wallet_address()
  );

-- ============================================================
-- VIEWS (convenience, no extra RLS needed — inherits from tables)
-- ============================================================

-- Leaderboard view: top 100 by current streak with user info
create or replace view leaderboard as
  select
    u.id,
    u.wallet_address,
    u.stark_name,
    u.total_yield_earned,
    s.current_streak,
    s.longest_streak,
    s.multiplier,
    s.last_proof_date,
    rank() over (order by s.current_streak desc, s.longest_streak desc) as rank
  from streaks s
  join users u on u.id = s.user_id
  where s.current_streak > 0
  order by rank
  limit 100;

-- Daily proof count — useful for dashboard stats
create or replace view daily_proof_counts as
  select
    date_trunc('day', submitted_at)::date as proof_date,
    count(*) as total_proofs,
    count(*) filter (where ai_validated = true) as valid_proofs
  from proofs
  group by proof_date
  order by proof_date desc;

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Compute multiplier from streak count (mirrors frontend logic)
create or replace function compute_multiplier(streak_days integer)
returns numeric language sql immutable as $$
  select case
    when streak_days >= 30 then 3.0
    when streak_days >= 7  then 2.0
    when streak_days >= 3  then 1.5
    else 1.0
  end
$$;

-- Upsert streak after a valid proof (called by submit-proof edge fn)
create or replace function upsert_streak(
  p_user_id uuid,
  p_proof_date date
)
returns table (
  current_streak integer,
  longest_streak integer,
  multiplier     numeric,
  was_reset      boolean
)
language plpgsql security definer as $$
declare
  v_current   integer := 0;
  v_longest   integer := 0;
  v_last_date date;
  v_reset     boolean := false;
  v_multi     numeric;
begin
  -- Get existing streak
  select s.current_streak, s.longest_streak, s.last_proof_date
  into v_current, v_longest, v_last_date
  from streaks s
  where s.user_id = p_user_id;

  if not found then
    -- First ever proof
    v_current := 1;
    v_longest := 1;
  elsif v_last_date is null then
    v_current := 1;
  elsif p_proof_date = v_last_date then
    -- Already proved today — no change
    null;
  elsif p_proof_date = v_last_date + interval '1 day' then
    -- Consecutive day — extend streak
    v_current := v_current + 1;
  else
    -- Gap — reset streak
    v_current := 1;
    v_reset := true;
  end if;

  -- Update longest
  if v_current > v_longest then
    v_longest := v_current;
  end if;

  v_multi := compute_multiplier(v_current);

  -- Upsert
  insert into streaks (user_id, current_streak, longest_streak, last_proof_date, multiplier, updated_at)
  values (p_user_id, v_current, v_longest, p_proof_date, v_multi, now())
  on conflict (user_id) do update set
    current_streak  = excluded.current_streak,
    longest_streak  = excluded.longest_streak,
    last_proof_date = excluded.last_proof_date,
    multiplier      = excluded.multiplier,
    updated_at      = now();

  return query select v_current, v_longest, v_multi, v_reset;
end;
$$;

comment on function upsert_streak is
  'Called by submit-proof edge function after a valid AI verification. '
  'Security definer so edge fn can call via anon key.';