import { useEffortCategories } from '../../contexts/EffortCategoryContext'
import type { SessionWithBlocks } from '../../lib/types'

interface YardageTotalsProps {
  sessions: SessionWithBlocks[]
}

export default function YardageTotals({ sessions }: YardageTotalsProps) {
  const { categories } = useEffortCategories()

  const categoryTotals = new Map<string, number>()
  let grandTotal = 0

  for (const session of sessions) {
    for (const block of session.blocks) {
      const catId = block.effort_category_id
      if (!catId) continue

      const blockYardage = block.sets.reduce(
        (sum, s) => sum + s.reps * s.distance * s.num_sets,
        0,
      )
      categoryTotals.set(catId, (categoryTotals.get(catId) ?? 0) + blockYardage)
      grandTotal += blockYardage
    }
  }

  // Add uncategorized yardage
  for (const session of sessions) {
    for (const block of session.blocks) {
      if (block.effort_category_id) continue
      const blockYardage = block.sets.reduce(
        (sum, s) => sum + s.reps * s.distance * s.num_sets,
        0,
      )
      grandTotal += blockYardage
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">Volume Summary</h3>

      <div className="space-y-2">
        {categories.map(cat => {
          const yardage = categoryTotals.get(cat.id) ?? 0
          if (yardage === 0) return null

          const pct = grandTotal > 0 ? ((yardage / grandTotal) * 100).toFixed(1) : '0'

          return (
            <div key={cat.id} className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <span className="text-sm text-gray-600 flex-1">{cat.name}</span>
              <span className="text-sm font-medium tabular-nums">
                {yardage.toLocaleString()}
              </span>
              <span className="text-xs text-gray-400 w-12 text-right">{pct}%</span>
            </div>
          )
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between items-center">
        <span className="text-sm font-semibold text-gray-800">Total</span>
        <span className="text-lg font-bold text-[#00263E] tabular-nums">
          {grandTotal.toLocaleString()} yds
        </span>
      </div>
    </div>
  )
}
