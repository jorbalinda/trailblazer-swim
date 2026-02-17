-- Effort Categories
create table effort_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#888888',
  sort_order integer not null default 0,
  description text,
  created_at timestamptz not null default now()
);

alter table effort_categories enable row level security;

create policy "Users manage own effort categories"
  on effort_categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Years
create table years (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  start_date date not null,
  end_date date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

alter table years enable row level security;

create policy "Users manage own years"
  on years for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Weeks
create table weeks (
  id uuid primary key default gen_random_uuid(),
  year_id uuid not null references years(id) on delete cascade,
  week_number integer not null check (week_number between 1 and 52),
  start_date date not null,
  event_text text,
  training_phase text,
  total_yardage integer not null default 0,
  weights_phase text,
  endurance text,
  threshold text,
  race_pace_training text,
  speed text,
  focus text,
  created_at timestamptz not null default now(),
  unique (year_id, week_number)
);

alter table weeks enable row level security;

create policy "Users manage own weeks"
  on weeks for all
  using (
    exists (
      select 1 from years where years.id = weeks.year_id and years.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from years where years.id = weeks.year_id and years.user_id = auth.uid()
    )
  );

-- Sessions
create table sessions (
  id uuid primary key default gen_random_uuid(),
  week_id uuid not null references weeks(id) on delete cascade,
  name text not null default 'Session',
  date date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table sessions enable row level security;

create policy "Users manage own sessions"
  on sessions for all
  using (
    exists (
      select 1 from weeks
      join years on years.id = weeks.year_id
      where weeks.id = sessions.week_id and years.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from weeks
      join years on years.id = weeks.year_id
      where weeks.id = sessions.week_id and years.user_id = auth.uid()
    )
  );

-- Blocks
create table blocks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  effort_category_id uuid references effort_categories(id) on delete set null,
  label text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table blocks enable row level security;

create policy "Users manage own blocks"
  on blocks for all
  using (
    exists (
      select 1 from sessions
      join weeks on weeks.id = sessions.week_id
      join years on years.id = weeks.year_id
      where sessions.id = blocks.session_id and years.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from sessions
      join weeks on weeks.id = sessions.week_id
      join years on years.id = weeks.year_id
      where sessions.id = blocks.session_id and years.user_id = auth.uid()
    )
  );

-- Sets
create table sets (
  id uuid primary key default gen_random_uuid(),
  block_id uuid not null references blocks(id) on delete cascade,
  reps integer not null default 1,
  distance integer not null default 0,
  unit text not null default 'yards',
  num_sets integer not null default 1,
  description text,
  stroke text,
  "interval" text,
  total_yardage integer generated always as (reps * distance * num_sets) stored,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table sets enable row level security;

create policy "Users manage own sets"
  on sets for all
  using (
    exists (
      select 1 from blocks
      join sessions on sessions.id = blocks.session_id
      join weeks on weeks.id = sessions.week_id
      join years on years.id = weeks.year_id
      where blocks.id = sets.block_id and years.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from blocks
      join sessions on sessions.id = blocks.session_id
      join weeks on weeks.id = sessions.week_id
      join years on years.id = weeks.year_id
      where blocks.id = sets.block_id and years.user_id = auth.uid()
    )
  );

-- Week Volume Summary (denormalized for chart performance)
create table week_volume_summary (
  id uuid primary key default gen_random_uuid(),
  week_id uuid not null references weeks(id) on delete cascade,
  effort_category_id uuid not null references effort_categories(id) on delete cascade,
  total_yardage integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (week_id, effort_category_id)
);

alter table week_volume_summary enable row level security;

create policy "Users manage own week volume summary"
  on week_volume_summary for all
  using (
    exists (
      select 1 from weeks
      join years on years.id = weeks.year_id
      where weeks.id = week_volume_summary.week_id and years.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from weeks
      join years on years.id = weeks.year_id
      where weeks.id = week_volume_summary.week_id and years.user_id = auth.uid()
    )
  );

-- Indexes for performance
create index idx_weeks_year_id on weeks(year_id);
create index idx_sessions_week_id on sessions(week_id);
create index idx_blocks_session_id on blocks(session_id);
create index idx_sets_block_id on sets(block_id);
create index idx_week_volume_summary_week_id on week_volume_summary(week_id);
create index idx_effort_categories_user_id on effort_categories(user_id);
