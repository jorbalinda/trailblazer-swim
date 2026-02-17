import { v4 as uuidv4 } from 'uuid'
import { useEffortCategories } from '../../contexts/EffortCategoryContext'
import type { BlockWithSets, SetEntry } from '../../lib/types'
import SetRow from './SetRow'

interface BlockEditorProps {
  block: BlockWithSets
  onChange: (block: BlockWithSets) => void
  onDelete: () => void
}

function makeEmptySet(blockId: string, sortOrder: number): SetEntry {
  return {
    id: uuidv4(),
    block_id: blockId,
    reps: 1,
    distance: 100,
    unit: 'yards',
    num_sets: 1,
    description: null,
    stroke: null,
    interval: null,
    total_yardage: 100,
    sort_order: sortOrder,
  }
}

export default function BlockEditor({ block, onChange, onDelete }: BlockEditorProps) {
  const { categories } = useEffortCategories()
  const selectedCategory = categories.find(c => c.id === block.effort_category_id)

  const handleSetChange = (setId: string, updates: Partial<SetEntry>) => {
    const newSets = block.sets.map(s =>
      s.id === setId ? { ...s, ...updates } : s,
    )
    onChange({ ...block, sets: newSets })
  }

  const handleDeleteSet = (setId: string) => {
    onChange({ ...block, sets: block.sets.filter(s => s.id !== setId) })
  }

  const handleAddSet = () => {
    const newSet = makeEmptySet(block.id, block.sets.length)
    onChange({ ...block, sets: [...block.sets, newSet] })
  }

  const blockYardage = block.sets.reduce(
    (sum, s) => sum + s.reps * s.distance * s.num_sets,
    0,
  )

  return (
    <div className="border-l-4 rounded-lg bg-white p-3 mb-2" style={{ borderColor: selectedCategory?.color ?? '#ccc' }}>
      <div className="flex items-center gap-3 mb-2">
        <select
          value={block.effort_category_id ?? ''}
          onChange={e => onChange({ ...block, effort_category_id: e.target.value || null })}
          className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
        >
          <option value="">Category</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        {selectedCategory && (
          <span
            className="inline-block w-3 h-3 rounded-full"
            style={{ backgroundColor: selectedCategory.color }}
          />
        )}

        <input
          type="text"
          value={block.label ?? ''}
          onChange={e => onChange({ ...block, label: e.target.value || null })}
          placeholder="Block label (e.g. Warm Up)"
          className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#BA1C21]"
        />

        <span className="text-sm font-semibold text-gray-600 tabular-nums">
          {blockYardage.toLocaleString()} yds
        </span>

        <button
          onClick={onDelete}
          className="text-red-400 hover:text-red-600 transition-colors"
          title="Delete block"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      <div className="space-y-0.5">
        {block.sets.map(set => (
          <SetRow
            key={set.id}
            set={set}
            onChange={updates => handleSetChange(set.id, updates)}
            onDelete={() => handleDeleteSet(set.id)}
          />
        ))}
      </div>

      <button
        onClick={handleAddSet}
        className="mt-2 text-xs text-[#00263E] hover:text-[#BA1C21] font-medium transition-colors"
      >
        + Add Set
      </button>
    </div>
  )
}
