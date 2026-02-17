import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useEffortCategories } from '../../contexts/EffortCategoryContext'
import type { Year, Week, WeekVolumeSummary } from '../../lib/types'

interface YearData {
  year: Year
  weeks: Week[]
  volumes: WeekVolumeSummary[]
}

export default function QuadViewPage() {
  const { user } = useAuth()
  const { categories } = useEffortCategories()
  const [yearDataList, setYearDataList] = useState<YearData[]>([])
  const [loading, setLoading] = useState(true)
  const scrollContainerRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    if (!user) return

    const load = async () => {
      const { data: years } = await supabase
        .from('years')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date')

      if (!years) {
        setLoading(false)
        return
      }

      const results: YearData[] = []

      for (const year of years) {
        const { data: weeks } = await supabase
          .from('weeks')
          .select('*')
          .eq('year_id', year.id)
          .order('week_number')

        const weekIds = (weeks ?? []).map(w => w.id)
        let volumes: WeekVolumeSummary[] = []

        if (weekIds.length > 0) {
          const { data: volData } = await supabase
            .from('week_volume_summary')
            .select('*')
            .in('week_id', weekIds)
          volumes = volData ?? []
        }

        results.push({ year, weeks: weeks ?? [], volumes })
      }

      setYearDataList(results)
      setLoading(false)
    }

    load()
  }, [user])

  // Synchronized horizontal scroll
  const handleScroll = (scrollingIndex: number) => {
    const scrollLeft = scrollContainerRefs.current[scrollingIndex]?.scrollLeft
    if (scrollLeft === undefined) return

    for (let i = 0; i < scrollContainerRefs.current.length; i++) {
      if (i === scrollingIndex) continue
      const el = scrollContainerRefs.current[i]
      if (el) {
        el.scrollLeft = scrollLeft
      }
    }
  }

  const handleAddYear = async () => {
    if (!user) return

    const lastYear = yearDataList[yearDataList.length - 1]
    const nextStartYear = lastYear
      ? parseInt(lastYear.year.label.split('-')[1])
      : new Date().getFullYear()

    const label = `${nextStartYear}-${nextStartYear + 1}`
    const startDate = `${nextStartYear}-08-25`
    const endDate = `${nextStartYear + 1}-08-02`

    const { data } = await supabase
      .from('years')
      .insert({ user_id: user.id, label, start_date: startDate, end_date: endDate, is_active: false })
      .select()
      .single()

    if (!data) return

    // Generate 52 weeks
    const weekRows = Array.from({ length: 52 }, (_, i) => {
      const d = new Date(startDate)
      d.setDate(d.getDate() + i * 7)
      return {
        year_id: data.id,
        week_number: i + 1,
        start_date: d.toISOString().split('T')[0],
      }
    })

    await supabase.from('weeks').insert(weekRows)

    const { data: weeks } = await supabase
      .from('weeks')
      .select('*')
      .eq('year_id', data.id)
      .order('week_number')

    setYearDataList(prev => [...prev, { year: data, weeks: weeks ?? [], volumes: [] }])
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00263E]" />
      </div>
    )
  }

  const maxWeekYardage = Math.max(
    ...yearDataList.flatMap(yd => yd.weeks.map(w => w.total_yardage)),
    1,
  )

  return (
    <div className="max-w-[1600px] mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#00263E]">Quad View</h1>

        <button
          onClick={handleAddYear}
          className="px-4 py-2 text-sm bg-[#00263E] text-white rounded-lg hover:bg-[#003a5c] transition-colors"
        >
          + Add Year
        </button>
      </div>

      <div className="space-y-4">
        {yearDataList.map((yd, yearIndex) => (
          <div key={yd.year.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-semibold text-[#00263E]">{yd.year.label}</h2>
              <span className="text-xs text-gray-500">
                {yd.year.start_date} — {yd.year.end_date}
              </span>
            </div>

            <div
              ref={el => { scrollContainerRefs.current[yearIndex] = el }}
              onScroll={() => handleScroll(yearIndex)}
              className="overflow-x-auto"
            >
              <div className="flex min-w-max">
                {yd.weeks.map(week => {
                  const weekVolumes = yd.volumes.filter(v => v.week_id === week.id)

                  return (
                    <div
                      key={week.id}
                      className="w-8 flex flex-col items-center border-r border-gray-100 shrink-0"
                    >
                      {/* Week number */}
                      <div className="text-[9px] text-gray-500 py-0.5">{week.week_number}</div>

                      {/* Mini stacked bar */}
                      <div className="w-5 h-16 bg-gray-100 rounded-sm overflow-hidden flex flex-col-reverse">
                        {categories.map(cat => {
                          const vol = weekVolumes.find(v => v.effort_category_id === cat.id)
                          const yardage = vol?.total_yardage ?? 0
                          const heightPct = maxWeekYardage > 0 ? (yardage / maxWeekYardage) * 100 : 0

                          if (heightPct === 0) return null

                          return (
                            <div
                              key={cat.id}
                              className="w-full"
                              style={{
                                height: `${heightPct}%`,
                                backgroundColor: cat.color,
                              }}
                              title={`${cat.name}: ${yardage.toLocaleString()} yds`}
                            />
                          )
                        })}
                      </div>

                      {/* Training phase color band */}
                      <div
                        className="w-full h-2 mt-0.5"
                        style={{
                          backgroundColor: week.training_phase
                            ? getPhaseColor(week.training_phase)
                            : '#f3f4f6',
                        }}
                        title={week.training_phase ?? ''}
                      />

                      {/* Event text */}
                      {week.event_text && (
                        <div
                          className="text-[7px] text-gray-600 truncate max-w-full px-0.5 mt-0.5"
                          title={week.event_text}
                        >
                          {week.event_text}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center gap-4 flex-wrap">
        {categories.map(cat => (
          <div key={cat.id} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: cat.color }} />
            <span className="text-xs text-gray-600">{cat.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function getPhaseColor(phase: string): string {
  const colors: Record<string, string> = {
    'General Prep': '#4CAF50',
    'Specific Prep': '#FF9800',
    'Pre-Competition': '#F44336',
    'Competition': '#9C27B0',
    'Taper': '#2196F3',
    'Recovery': '#4FC3F7',
  }
  return colors[phase] ?? '#e5e7eb'
}
