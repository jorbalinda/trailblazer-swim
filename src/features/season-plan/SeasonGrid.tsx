import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Week } from '../../lib/types'

const TRAINING_PHASES = ['General Prep', 'Specific Prep', 'Pre-Competition', 'Competition', 'Taper', 'Recovery'] as const
const WEIGHTS_PHASES = ['Hypertrophy', 'Strength', 'Power', 'Maintenance', 'Off'] as const

const PHASE_COLORS: Record<string, string> = {
  'General Prep': '#4CAF50',
  'Specific Prep': '#FF9800',
  'Pre-Competition': '#F44336',
  'Competition': '#9C27B0',
  'Taper': '#2196F3',
  'Recovery': '#4FC3F7',
}

interface SeasonGridProps {
  weeks: Week[]
  onWeekUpdate: (weekId: string, updates: Partial<Week>) => void
}

export default function SeasonGrid({ weeks, onWeekUpdate }: SeasonGridProps) {
  const navigate = useNavigate()

  const handleCellChange = useCallback(
    async (weekId: string, field: keyof Week, value: string | null) => {
      onWeekUpdate(weekId, { [field]: value })
      await supabase.from('weeks').update({ [field]: value }).eq('id', weekId)
    },
    [onWeekUpdate],
  )

  const getMonthLabel = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short' })
  }

  const getDateLabel = (dateStr: string) => {
    const d = new Date(dateStr)
    return `${d.getMonth() + 1}/${d.getDate()}`
  }

  // Group weeks by month for header
  const monthGroups: Array<{ label: string; span: number }> = []
  let currentMonth = ''
  for (const week of weeks) {
    const month = getMonthLabel(week.start_date)
    if (month === currentMonth) {
      monthGroups[monthGroups.length - 1].span++
    } else {
      monthGroups.push({ label: month, span: 1 })
      currentMonth = month
    }
  }

  return (
    <div className="overflow-x-auto border border-gray-200 rounded-lg">
      <table className="text-xs border-collapse min-w-max">
        <thead>
          {/* Month header */}
          <tr>
            <th className="sticky left-0 bg-gray-100 px-3 py-1.5 text-left font-semibold border-b border-r border-gray-200 min-w-[120px]">
              Month
            </th>
            {monthGroups.map((mg, i) => (
              <th
                key={i}
                colSpan={mg.span}
                className="bg-gray-100 px-1 py-1.5 text-center font-semibold border-b border-r border-gray-200"
              >
                {mg.label}
              </th>
            ))}
          </tr>

          {/* Week number header */}
          <tr>
            <th className="sticky left-0 bg-gray-50 px-3 py-1 text-left font-medium border-b border-r border-gray-200">
              Week
            </th>
            {weeks.map(w => (
              <th
                key={w.id}
                className="bg-gray-50 px-1 py-1 text-center font-medium border-b border-r border-gray-200 cursor-pointer hover:bg-blue-50"
                onClick={() => navigate(`/workout?week=${w.week_number}`)}
                title="Click to open workout builder"
              >
                {w.week_number}
              </th>
            ))}
          </tr>

          {/* Date row */}
          <tr>
            <th className="sticky left-0 bg-gray-50 px-3 py-1 text-left font-medium border-b border-r border-gray-200">
              Date
            </th>
            {weeks.map(w => (
              <td key={w.id} className="px-1 py-1 text-center border-b border-r border-gray-200 text-gray-500">
                {getDateLabel(w.start_date)}
              </td>
            ))}
          </tr>
        </thead>

        <tbody>
          {/* Events row */}
          <tr>
            <td className="sticky left-0 bg-white px-3 py-1.5 font-medium border-b border-r border-gray-200">
              Events
            </td>
            {weeks.map(w => (
              <td key={w.id} className="px-1 py-1 border-b border-r border-gray-200">
                <input
                  type="text"
                  value={w.event_text ?? ''}
                  onChange={e => handleCellChange(w.id, 'event_text', e.target.value || null)}
                  className="w-full bg-transparent text-center focus:outline-none focus:bg-yellow-50 rounded text-[10px]"
                  title={w.event_text ?? ''}
                />
              </td>
            ))}
          </tr>

          {/* Training Phase */}
          <tr>
            <td className="sticky left-0 bg-white px-3 py-1.5 font-medium border-b border-r border-gray-200">
              Training Phase
            </td>
            {weeks.map(w => (
              <td
                key={w.id}
                className="px-0 py-0 border-b border-r border-gray-200"
                style={{
                  backgroundColor: w.training_phase
                    ? (PHASE_COLORS[w.training_phase] ?? '#eee') + '30'
                    : undefined,
                }}
              >
                <select
                  value={w.training_phase ?? ''}
                  onChange={e => handleCellChange(w.id, 'training_phase', e.target.value || null)}
                  className="w-full bg-transparent text-center focus:outline-none text-[10px] py-1 cursor-pointer"
                >
                  <option value="">—</option>
                  {TRAINING_PHASES.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </td>
            ))}
          </tr>

          {/* Yardage */}
          <tr>
            <td className="sticky left-0 bg-white px-3 py-1.5 font-medium border-b border-r border-gray-200">
              Total Yardage
            </td>
            {weeks.map(w => (
              <td key={w.id} className="px-1 py-1 border-b border-r border-gray-200 text-center font-medium">
                {w.total_yardage > 0 ? `${(w.total_yardage / 1000).toFixed(1)}k` : '—'}
              </td>
            ))}
          </tr>

          {/* Weights Phase */}
          <tr>
            <td className="sticky left-0 bg-white px-3 py-1.5 font-medium border-b border-r border-gray-200">
              Weights Phase
            </td>
            {weeks.map(w => (
              <td key={w.id} className="px-0 py-0 border-b border-r border-gray-200">
                <select
                  value={w.weights_phase ?? ''}
                  onChange={e => handleCellChange(w.id, 'weights_phase', e.target.value || null)}
                  className="w-full bg-transparent text-center focus:outline-none text-[10px] py-1 cursor-pointer"
                >
                  <option value="">—</option>
                  {WEIGHTS_PHASES.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </td>
            ))}
          </tr>

          {/* Editable text rows */}
          {(['endurance', 'threshold', 'race_pace_training', 'speed', 'focus'] as const).map(field => (
            <tr key={field}>
              <td className="sticky left-0 bg-white px-3 py-1.5 font-medium border-b border-r border-gray-200 capitalize">
                {field.replace(/_/g, ' ')}
              </td>
              {weeks.map(w => (
                <td key={w.id} className="px-1 py-1 border-b border-r border-gray-200">
                  <input
                    type="text"
                    value={(w[field] as string) ?? ''}
                    onChange={e => handleCellChange(w.id, field, e.target.value || null)}
                    className="w-full bg-transparent text-center focus:outline-none focus:bg-blue-50 rounded text-[10px]"
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
