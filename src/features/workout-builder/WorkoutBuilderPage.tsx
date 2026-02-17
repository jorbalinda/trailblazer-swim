import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import type { Week, Year, SessionWithBlocks, BlockWithSets, SetEntry } from '../../lib/types'
import SessionCard from './SessionCard'
import YardageTotals from './YardageTotals'
import TextPasteModal from '../workout-builder/TextPasteModal'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export default function WorkoutBuilderPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [years, setYears] = useState<Year[]>([])
  const [weeks, setWeeks] = useState<Week[]>([])
  const [selectedYearId, setSelectedYearId] = useState<string>('')
  const [selectedWeekId, setSelectedWeekId] = useState<string>('')
  const [selectedDay, setSelectedDay] = useState<number>(0)
  const [sessions, setSessions] = useState<SessionWithBlocks[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showPasteModal, setShowPasteModal] = useState(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load years
  useEffect(() => {
    if (!user) return

    supabase
      .from('years')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date')
      .then(({ data }) => {
        if (!data) return
        setYears(data)
        const activeYear = data.find(y => y.is_active) ?? data[0]
        if (activeYear) {
          setSelectedYearId(activeYear.id)
        }
      })
  }, [user])

  // Load weeks for selected year
  useEffect(() => {
    if (!selectedYearId) return

    supabase
      .from('weeks')
      .select('*')
      .eq('year_id', selectedYearId)
      .order('week_number')
      .then(({ data }) => {
        if (!data) return
        setWeeks(data)

        const weekParam = searchParams.get('week')
        if (weekParam) {
          const matchWeek = data.find(w => w.week_number === parseInt(weekParam))
          if (matchWeek) {
            setSelectedWeekId(matchWeek.id)
            return
          }
        }

        if (data.length > 0) {
          setSelectedWeekId(data[0].id)
        }
      })
  }, [selectedYearId, searchParams])

  // Load sessions for selected week + day
  const loadSessions = useCallback(async () => {
    if (!selectedWeekId) return

    setLoading(true)

    const selectedWeek = weeks.find(w => w.id === selectedWeekId)
    if (!selectedWeek) {
      setLoading(false)
      return
    }

    const dayDate = new Date(selectedWeek.start_date)
    dayDate.setDate(dayDate.getDate() + selectedDay)
    const dateStr = dayDate.toISOString().split('T')[0]

    const { data: sessionData } = await supabase
      .from('sessions')
      .select(`
        *,
        blocks:blocks(
          *,
          effort_category:effort_categories(*),
          sets:sets(*)
        )
      `)
      .eq('week_id', selectedWeekId)
      .eq('date', dateStr)
      .order('sort_order')

    if (sessionData) {
      const mapped: SessionWithBlocks[] = sessionData.map((s) => ({
        ...s,
        blocks: (s.blocks as BlockWithSets[])
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((b) => ({
            ...b,
            sets: (b.sets as SetEntry[]).sort((a, b) => a.sort_order - b.sort_order),
          })),
      }))
      setSessions(mapped)
    } else {
      setSessions([])
    }

    setLoading(false)
  }, [selectedWeekId, selectedDay, weeks])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  // Debounced auto-save
  const saveToSupabase = useCallback(async (sessionsToSave: SessionWithBlocks[]) => {
    if (!selectedWeekId) return

    setSaving(true)

    for (const session of sessionsToSave) {
      await supabase.from('sessions').upsert({
        id: session.id,
        week_id: session.week_id,
        name: session.name,
        date: session.date,
        sort_order: session.sort_order,
      })

      for (const block of session.blocks) {
        await supabase.from('blocks').upsert({
          id: block.id,
          session_id: block.session_id,
          effort_category_id: block.effort_category_id,
          label: block.label,
          sort_order: block.sort_order,
        })

        for (const set of block.sets) {
          await supabase.from('sets').upsert({
            id: set.id,
            block_id: set.block_id,
            reps: set.reps,
            distance: set.distance,
            unit: set.unit,
            num_sets: set.num_sets,
            description: set.description,
            stroke: set.stroke,
            interval: set.interval,
            sort_order: set.sort_order,
          })
        }
      }
    }

    // Recompute week volume summary
    await recomputeWeekVolume(selectedWeekId)

    setSaving(false)
  }, [selectedWeekId])

  const debouncedSave = useCallback(
    (sessionsToSave: SessionWithBlocks[]) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
      saveTimerRef.current = setTimeout(() => {
        saveToSupabase(sessionsToSave)
      }, 500)
    },
    [saveToSupabase],
  )

  const handleSessionChange = (sessionId: string, updated: SessionWithBlocks) => {
    const newSessions = sessions.map(s => (s.id === sessionId ? updated : s))
    setSessions(newSessions)
    debouncedSave(newSessions)
  }

  const handleDeleteSession = async (sessionId: string) => {
    await supabase.from('sessions').delete().eq('id', sessionId)
    const newSessions = sessions.filter(s => s.id !== sessionId)
    setSessions(newSessions)
    if (selectedWeekId) {
      await recomputeWeekVolume(selectedWeekId)
    }
  }

  const handleAddSession = () => {
    const selectedWeek = weeks.find(w => w.id === selectedWeekId)
    if (!selectedWeek) return

    const dayDate = new Date(selectedWeek.start_date)
    dayDate.setDate(dayDate.getDate() + selectedDay)

    const newSession: SessionWithBlocks = {
      id: uuidv4(),
      week_id: selectedWeekId,
      name: `Session ${sessions.length + 1}`,
      date: dayDate.toISOString().split('T')[0],
      sort_order: sessions.length,
      blocks: [],
    }
    const newSessions = [...sessions, newSession]
    setSessions(newSessions)
    debouncedSave(newSessions)
  }

  const handlePastedSessions = (newSessions: SessionWithBlocks[]) => {
    const merged = [...sessions, ...newSessions]
    setSessions(merged)
    debouncedSave(merged)
    setShowPasteModal(false)
  }

  const selectedWeek = weeks.find(w => w.id === selectedWeekId)

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#00263E]">Workout Builder</h1>

        <div className="flex items-center gap-2">
          {saving && <span className="text-xs text-gray-400">Saving...</span>}

          <button
            onClick={() => setShowPasteModal(true)}
            className="px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Paste Workout
          </button>
        </div>
      </div>

      {/* Year + Week selectors */}
      <div className="flex items-center gap-4 mb-4">
        <select
          value={selectedYearId}
          onChange={e => setSelectedYearId(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#BA1C21]"
        >
          {years.map(y => (
            <option key={y.id} value={y.id}>{y.label}</option>
          ))}
        </select>

        <select
          value={selectedWeekId}
          onChange={e => {
            setSelectedWeekId(e.target.value)
            const w = weeks.find(w => w.id === e.target.value)
            if (w) {
              setSearchParams({ week: w.week_number.toString() })
            }
          }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#BA1C21]"
        >
          {weeks.map(w => (
            <option key={w.id} value={w.id}>
              Week {w.week_number} — {new Date(w.start_date).toLocaleDateString()}
              {w.event_text ? ` (${w.event_text})` : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Day tabs */}
      <div className="flex gap-1 mb-4">
        {DAYS.map((day, index) => {
          const dayDate = selectedWeek
            ? new Date(new Date(selectedWeek.start_date).getTime() + index * 86400000)
            : null

          return (
            <button
              key={day}
              onClick={() => setSelectedDay(index)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedDay === index
                  ? 'bg-[#00263E] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {day}
              {dayDate && (
                <span className="ml-1 text-xs opacity-70">
                  {dayDate.getMonth() + 1}/{dayDate.getDate()}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Sessions */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading sessions...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
          <div className="space-y-4">
            {sessions.map(session => (
              <SessionCard
                key={session.id}
                session={session}
                onChange={updated => handleSessionChange(session.id, updated)}
                onDelete={() => handleDeleteSession(session.id)}
              />
            ))}

            <button
              onClick={handleAddSession}
              className="w-full py-3 text-sm text-[#00263E] hover:text-[#BA1C21] font-medium border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
            >
              + Add Session
            </button>
          </div>

          <div className="lg:sticky lg:top-20 self-start">
            <YardageTotals sessions={sessions} />
          </div>
        </div>
      )}

      {showPasteModal && (
        <TextPasteModal
          weekId={selectedWeekId}
          dayIndex={selectedDay}
          week={selectedWeek ?? null}
          existingSessionCount={sessions.length}
          onConfirm={handlePastedSessions}
          onClose={() => setShowPasteModal(false)}
        />
      )}
    </div>
  )
}

async function recomputeWeekVolume(weekId: string) {
  // Delete existing summaries
  await supabase.from('week_volume_summary').delete().eq('week_id', weekId)

  // Fetch all blocks+sets for this week
  const { data: sessionData } = await supabase
    .from('sessions')
    .select(`blocks(effort_category_id, sets(reps, distance, num_sets))`)
    .eq('week_id', weekId)

  if (!sessionData) return

  const categoryTotals = new Map<string, number>()

  for (const session of sessionData) {
    for (const block of session.blocks as Array<{ effort_category_id: string | null; sets: Array<{ reps: number; distance: number; num_sets: number }> }>) {
      if (!block.effort_category_id) continue
      const blockYardage = (block.sets ?? []).reduce(
        (sum, s) => sum + s.reps * s.distance * s.num_sets,
        0,
      )
      categoryTotals.set(
        block.effort_category_id,
        (categoryTotals.get(block.effort_category_id) ?? 0) + blockYardage,
      )
    }
  }

  // Insert new summaries
  const rows = Array.from(categoryTotals.entries()).map(([catId, yardage]) => ({
    week_id: weekId,
    effort_category_id: catId,
    total_yardage: yardage,
  }))

  if (rows.length > 0) {
    await supabase.from('week_volume_summary').insert(rows)
  }

  // Update week total
  const total = Array.from(categoryTotals.values()).reduce((a, b) => a + b, 0)
  await supabase.from('weeks').update({ total_yardage: total }).eq('id', weekId)
}
