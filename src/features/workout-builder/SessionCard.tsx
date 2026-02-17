import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import type { BlockWithSets, SessionWithBlocks } from '../../lib/types'
import BlockEditor from './BlockEditor'

interface SessionCardProps {
  session: SessionWithBlocks
  onChange: (session: SessionWithBlocks) => void
  onDelete: () => void
}

function makeEmptyBlock(sessionId: string, sortOrder: number): BlockWithSets {
  return {
    id: uuidv4(),
    session_id: sessionId,
    effort_category_id: null,
    label: null,
    sort_order: sortOrder,
    sets: [],
  }
}

export default function SessionCard({ session, onChange, onDelete }: SessionCardProps) {
  const [collapsed, setCollapsed] = useState(false)

  const totalYardage = session.blocks.reduce(
    (sum, block) =>
      sum + block.sets.reduce((bSum, s) => bSum + s.reps * s.distance * s.num_sets, 0),
    0,
  )

  const handleBlockChange = (blockId: string, updated: BlockWithSets) => {
    const newBlocks = session.blocks.map(b => (b.id === blockId ? updated : b))
    onChange({ ...session, blocks: newBlocks })
  }

  const handleDeleteBlock = (blockId: string) => {
    onChange({ ...session, blocks: session.blocks.filter(b => b.id !== blockId) })
  }

  const handleAddBlock = () => {
    const newBlock = makeEmptyBlock(session.id, session.blocks.length)
    onChange({ ...session, blocks: [...session.blocks, newBlock] })
  }

  return (
    <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
      <div
        className="flex items-center justify-between px-4 py-3 bg-gray-100 cursor-pointer select-none"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-3">
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform ${collapsed ? '' : 'rotate-90'}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          <input
            type="text"
            value={session.name}
            onChange={e => { e.stopPropagation(); onChange({ ...session, name: e.target.value }) }}
            onClick={e => e.stopPropagation()}
            className="font-medium text-sm bg-transparent border-b border-transparent hover:border-gray-400 focus:border-[#BA1C21] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-600 tabular-nums">
            {totalYardage.toLocaleString()} yds
          </span>
          <button
            onClick={e => { e.stopPropagation(); onDelete() }}
            className="text-red-400 hover:text-red-600 transition-colors"
            title="Delete session"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-4 space-y-2">
          {session.blocks.map(block => (
            <BlockEditor
              key={block.id}
              block={block}
              onChange={updated => handleBlockChange(block.id, updated)}
              onDelete={() => handleDeleteBlock(block.id)}
            />
          ))}

          <button
            onClick={handleAddBlock}
            className="w-full py-2 text-sm text-[#00263E] hover:text-[#BA1C21] font-medium border border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
          >
            + Add Block
          </button>
        </div>
      )}
    </div>
  )
}
