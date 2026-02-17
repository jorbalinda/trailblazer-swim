-- Function to seed default data for a new user
create or replace function seed_default_data_for_user(p_user_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_year_id uuid;
  v_week_start date;
  v_events jsonb;
begin
  -- Insert default effort categories
  insert into effort_categories (user_id, name, color, sort_order, description) values
    (p_user_id, 'Recovery',   '#4FC3F7', 0, 'Warm-up, cool-down, easy swimming'),
    (p_user_id, 'Endurance',  '#4CAF50', 1, 'Aerobic base building'),
    (p_user_id, 'Threshold',  '#FF9800', 2, 'Lactate threshold work'),
    (p_user_id, 'Race Pace',  '#F44336', 3, 'Event-specific pace work'),
    (p_user_id, 'Max',        '#9C27B0', 4, 'All-out sprint / max effort');

  -- Insert 2025-2026 year
  insert into years (id, user_id, label, start_date, end_date, is_active)
  values (gen_random_uuid(), p_user_id, '2025-2026', '2025-08-25', '2026-08-02', true)
  returning id into v_year_id;

  -- Generate 52 weeks starting from 2025-08-25
  for i in 1..52 loop
    v_week_start := '2025-08-25'::date + ((i - 1) * 7);
    insert into weeks (year_id, week_number, start_date)
    values (v_year_id, i, v_week_start);
  end loop;

  -- Set notable events on specific weeks
  v_events := '{
    "3":  "Classes Start",
    "8":  "CCSA Invite",
    "12": "Dixie Duel",
    "15": "Winter Break",
    "18": "Conference Champs",
    "20": "WAC Champs",
    "24": "NCAA Zone",
    "26": "NCAA Champs",
    "30": "Spring Break",
    "36": "End of Season",
    "40": "Summer Training",
    "48": "Pre-Season Camp"
  }'::jsonb;

  update weeks
  set event_text = v_events ->> week_number::text
  where year_id = v_year_id
    and v_events ? week_number::text;
end;
$$;

-- Trigger to auto-seed data when a new user signs up
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  perform seed_default_data_for_user(new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function handle_new_user();
