import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useEffortCategories } from '../../contexts/EffortCategoryContext'
import type { Year, Week, WeekVolumeSummary } from '../../lib/types'
import VolumeChart from './VolumeChart'
import SeasonGrid from './SeasonGrid'

export default function SeasonPlanPage() {
  const { user } = useAuth()
  const { categories } = useEffortCategories()
  const [years, setYears] = useState<Year[]>([])
  const [selectedYearId, setSelectedYearId] = useState<string>('')
  const [weeks, setWeeks] = useState<Week[]>([])
  const [volumeSummaries, setVolumeSummaries] = useState<WeekVolumeSummary[]>([])
  const [loading, setLoading] = useState(true)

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

  // Load weeks + volume summaries for selected year
  useEffect(() => {
    if (!selectedYearId) return

    setLoading(true)

    Promise.all([
      supabase
        .from('weeks')
        .select('*')
        .eq('year_id', selectedYearId)
        .order('week_number'),
      supabase
        .from('week_volume_summary')
        .select('*')
        .in(
          'week_id',
          [] as string[], // Will be populated after weeks load
        ),
    ]).then(async ([weekResult]) => {
      const weekData = weekResult.data ?? []
      setWeeks(weekData)

      if (weekData.length > 0) {
        const weekIds = weekData.map(w => w.id)
        const { data: volData } = await supabase
          .from('week_volume_summary')
          .select('*')
          .in('week_id', weekIds)

        setVolumeSummaries(volData ?? [])
      }

      setLoading(false)
    })
  }, [selectedYearId])

  const handleWeekUpdate = useCallback((weekId: string, updates: Partial<Week>) => {
    setWeeks(prev => prev.map(w => (w.id === weekId ? { ...w, ...updates } : w)))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00263E]" />
      </div>
    )
  }

  return (
    <div className="max-w-[1600px] mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#00263E]">Season Plan</h1>

        <select
          value={selectedYearId}
          onChange={e => setSelectedYearId(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#BA1C21]"
        >
          {years.map(y => (
            <option key={y.id} value={y.id}>{y.label}</option>
          ))}
        </select>
      </div>

      {/* Volume Chart — Hero Feature */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">Weekly Volume by Effort Category</h2>
        <VolumeChart
          weeks={weeks}
          volumeSummaries={volumeSummaries}
          categories={categories}
        />

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-2">
          {categories.map(cat => (
            <div key={cat.id} className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: cat.color }}
              />
              <span className="text-xs text-gray-600">{cat.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Season Grid */}
      <SeasonGrid weeks={weeks} onWeekUpdate={handleWeekUpdate} />
    </div>
  )
}
