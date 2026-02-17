import { useMemo, useState } from 'react'
import { useEffortCategories } from '../../contexts/EffortCategoryContext'
import { parseWorkoutText, parsedBlocksToSessions } from '../../utils/workoutParser'
import type { SessionWithBlocks, Week } from '../../lib/types'

interface TextPasteModalProps {
  weekId: string
  dayIndex: number
  week: Week | null
  existingSessionCount: number
  onConfirm: (sessions: SessionWithBlocks[]) => void
  onClose: () => void
}

export default function TextPasteModal({
  weekId,
  dayIndex,
  week,
  existingSessionCount,
  onConfirm,
  onClose,
}: TextPasteModalProps) {
  const { categories } = useEffortCategories()
  const [text, setText] = useState('')

  const parsedBlocks = useMemo(() => parseWorkoutText(text), [text])

  // Map for overriding effort categories
  const [overrides, setOverrides] = useState<Map<number, string>>(new Map())

  const handleOverride = (blockIndex: number, categoryId: string) => {
    setOverrides(prev => {
      const next = new Map(prev)
      next.set(blockIndex, categoryId)
      return next
    })
  }

  const handleConfirm = () => {
    const categoryMap = new Map<string, string>()
    for (const cat of categories) {
      categoryMap.set(cat.name, cat.id)
    }

    // Apply overrides
    const finalBlocks = parsedBlocks.map((pb, i) => {
      const overrideId = overrides.get(i)
      if (overrideId) {
        const cat = categories.find(c => c.id === overrideId)
        return { ...pb, effortHint: cat?.name ?? pb.effortHint }
      }
      return pb
    })

    const dateStr = week
      ? (() => {
          const d = new Date(week.start_date)
          d.setDate(d.getDate() + dayIndex)
          return d.toISOString().split('T')[0]
        })()
      : new Date().toISOString().split('T')[0]

    const sessions = parsedBlocksToSessions(
      finalBlocks,
      weekId,
      dateStr,
      categoryMap,
      existingSessionCount,
    )

    onConfirm(sessions)
  }

  const totalYardage = parsedBlocks.reduce(
    (sum, block) =>
      sum + block.sets.reduce((bSum, s) => bSum + s.reps * s.distance * s.numSets, 0),
    0,
  )

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#00263E]">Paste Workout</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex min-h-0">
          {/* Left: text input */}
          <div className="w-1/2 p-4 border-r border-gray-200 flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-2">
              Paste workout text
            </label>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={`Warm Up\n4x100 Free easy\n\nMain Set\n10x100 Free on 1:30\n4x50 Fly sprint (2 sets)\n\nCool Down\n200 easy choice`}
              className="flex-1 p-3 border border-gray-300 rounded-lg text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-[#BA1C21]"
            />
          </div>

          {/* Right: preview */}
          <div className="w-1/2 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-700">Preview</span>
              {totalYardage > 0 && (
                <span className="text-sm font-semibold text-[#00263E]">
                  {totalYardage.toLocaleString()} yds
                </span>
              )}
            </div>

            {parsedBlocks.length === 0 ? (
              <div className="text-sm text-gray-400 text-center py-8">
                Paste workout text on the left to see a preview
              </div>
            ) : (
              <div className="space-y-3">
                {parsedBlocks.map((block, blockIndex) => {
                  const overrideId = overrides.get(blockIndex)
                  const matchedCategory = overrideId
                    ? categories.find(c => c.id === overrideId)
                    : block.effortHint
                      ? categories.find(c => c.name === block.effortHint)
                      : null

                  return (
                    <div
                      key={blockIndex}
                      className="border-l-4 rounded-lg bg-gray-50 p-3"
                      style={{ borderColor: matchedCategory?.color ?? '#ccc' }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-medium">{block.label || 'Block'}</span>

                        <select
                          value={overrideId ?? (matchedCategory?.id ?? '')}
                          onChange={e => handleOverride(blockIndex, e.target.value)}
                          className="ml-auto text-xs px-1.5 py-0.5 border border-gray-300 rounded"
                        >
                          <option value="">Uncategorized</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </select>
                      </div>

                      {block.sets.map((set, setIndex) => (
                        <div key={setIndex} className="text-xs text-gray-600 py-0.5 flex gap-2">
                          <span className="font-mono">
                            {set.reps}x{set.distance}
                            {set.numSets > 1 ? ` (${set.numSets} sets)` : ''}
                          </span>
                          {set.stroke && <span className="text-gray-400">{set.stroke}</span>}
                          {set.interval && <span className="text-gray-400">@{set.interval}</span>}
                          <span className="ml-auto font-medium tabular-nums">
                            {(set.reps * set.distance * set.numSets).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={parsedBlocks.length === 0}
            className="px-4 py-2 text-sm bg-[#BA1C21] text-white rounded-lg font-medium hover:bg-[#9a171c] disabled:opacity-50 transition-colors"
          >
            Import Workout
          </button>
        </div>
      </div>
    </div>
  )
}
