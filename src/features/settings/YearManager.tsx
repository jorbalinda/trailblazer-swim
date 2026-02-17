import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import type { Year } from '../../lib/types'

export default function YearManager() {
  const { user } = useAuth()
  const [years, setYears] = useState<Year[]>([])
  const [loading, setLoading] = useState(true)

  const fetchYears = async () => {
    if (!user) return

    const { data } = await supabase
      .from('years')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date')

    setYears(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchYears()
  }, [user])

  const handleAddYear = async () => {
    if (!user) return

    const lastYear = years[years.length - 1]
    const nextStartYear = lastYear
      ? parseInt(lastYear.label.split('-')[1])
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
    await fetchYears()
  }

  const handleSetActive = async (yearId: string) => {
    if (!user) return

    // Deactivate all
    await supabase.from('years').update({ is_active: false }).eq('user_id', user.id)
    // Activate selected
    await supabase.from('years').update({ is_active: true }).eq('id', yearId)
    await fetchYears()
  }

  const handleDeleteYear = async (yearId: string) => {
    if (!confirm('Delete this year and all its data? This cannot be undone.')) return

    await supabase.from('years').delete().eq('id', yearId)
    await fetchYears()
  }

  if (loading) {
    return <div className="text-center py-4 text-gray-500">Loading years...</div>
  }

  return (
    <div className="space-y-3">
      {years.map(year => (
        <div key={year.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
          <span className="font-medium text-sm flex-1">{year.label}</span>
          <span className="text-xs text-gray-500">
            {year.start_date} — {year.end_date}
          </span>
          {year.is_active ? (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
              Active
            </span>
          ) : (
            <button
              onClick={() => handleSetActive(year.id)}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Set Active
            </button>
          )}
          <button
            onClick={() => handleDeleteYear(year.id)}
            className="text-red-400 hover:text-red-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      ))}

      <button
        onClick={handleAddYear}
        className="w-full py-2 text-sm text-[#00263E] hover:text-[#BA1C21] font-medium border border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
      >
        + Add Year
      </button>
    </div>
  )
}
