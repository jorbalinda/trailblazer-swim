import type { SetEntry } from '../../lib/types'

const STROKES = ['Free', 'Back', 'Breast', 'Fly', 'IM', 'Choice', 'Kick', 'Pull', 'Drill']

interface SetRowProps {
  set: SetEntry
  onChange: (updates: Partial<SetEntry>) => void
  onDelete: () => void
}

export default function SetRow({ set, onChange, onDelete }: SetRowProps) {
  const totalYardage = set.reps * set.distance * set.num_sets

  return (
    <div className="flex items-center gap-2 py-1 group">
      <input
        type="number"
        min={1}
        value={set.reps}
        onChange={e => onChange({ reps: parseInt(e.target.value) || 1 })}
        className="w-14 px-1.5 py-1 border border-gray-300 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
        title="Reps"
      />
      <span className="text-gray-400 text-sm">x</span>
      <input
        type="number"
        min={0}
        step={25}
        value={set.distance}
        onChange={e => onChange({ distance: parseInt(e.target.value) || 0 })}
        className="w-18 px-1.5 py-1 border border-gray-300 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
        title="Distance"
      />

      {set.num_sets > 1 && (
        <>
          <span className="text-gray-400 text-sm">x</span>
          <span className="text-sm font-medium text-gray-600">{set.num_sets}</span>
        </>
      )}

      <input
        type="number"
        min={1}
        value={set.num_sets}
        onChange={e => onChange({ num_sets: parseInt(e.target.value) || 1 })}
        className="w-14 px-1.5 py-1 border border-gray-300 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
        title="Sets"
      />

      <span className="text-gray-400 text-sm">=</span>
      <span className="w-16 text-sm font-semibold text-right tabular-nums">
        {totalYardage.toLocaleString()}
      </span>

      <select
        value={set.stroke ?? ''}
        onChange={e => onChange({ stroke: e.target.value || null })}
        className="px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
      >
        <option value="">Stroke</option>
        {STROKES.map(s => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <input
        type="text"
        value={set.interval ?? ''}
        onChange={e => onChange({ interval: e.target.value || null })}
        placeholder="Interval"
        className="w-20 px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
      />

      <input
        type="text"
        value={set.description ?? ''}
        onChange={e => onChange({ description: e.target.value || null })}
        placeholder="Notes"
        className="flex-1 px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
      />

      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity"
        title="Delete set"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
