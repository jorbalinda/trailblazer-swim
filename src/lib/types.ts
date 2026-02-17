export interface EffortCategory {
  id: string
  user_id: string
  name: string
  color: string
  sort_order: number
  description: string | null
}

export interface Year {
  id: string
  user_id: string
  label: string
  start_date: string
  end_date: string
  is_active: boolean
}

export interface Week {
  id: string
  year_id: string
  week_number: number
  start_date: string
  event_text: string | null
  training_phase: string | null
  total_yardage: number
  weights_phase: string | null
  endurance: string | null
  threshold: string | null
  race_pace_training: string | null
  speed: string | null
  focus: string | null
}

export interface Session {
  id: string
  week_id: string
  name: string
  date: string | null
  sort_order: number
}

export interface Block {
  id: string
  session_id: string
  effort_category_id: string | null
  label: string | null
  sort_order: number
}

export interface SetEntry {
  id: string
  block_id: string
  reps: number
  distance: number
  unit: string
  num_sets: number
  description: string | null
  stroke: string | null
  interval: string | null
  total_yardage: number
  sort_order: number
}

export interface WeekVolumeSummary {
  id: string
  week_id: string
  effort_category_id: string
  total_yardage: number
}

export interface BlockWithSets extends Block {
  sets: SetEntry[]
  effort_category?: EffortCategory
}

export interface SessionWithBlocks extends Session {
  blocks: BlockWithSets[]
}
