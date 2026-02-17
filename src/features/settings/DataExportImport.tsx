import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'

export default function DataExportImport() {
  const { user } = useAuth()
  const [importing, setImporting] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const handleExport = async () => {
    if (!user) return

    setStatus('Exporting...')

    const [
      { data: categories },
      { data: years },
    ] = await Promise.all([
      supabase.from('effort_categories').select('*').eq('user_id', user.id),
      supabase.from('years').select('*').eq('user_id', user.id),
    ])

    const yearIds = (years ?? []).map(y => y.id)
    let weeks: unknown[] = []
    let sessions: unknown[] = []
    let blocks: unknown[] = []
    let sets: unknown[] = []
    let volumeSummaries: unknown[] = []

    if (yearIds.length > 0) {
      const { data: weekData } = await supabase
        .from('weeks')
        .select('*')
        .in('year_id', yearIds)

      weeks = weekData ?? []

      const weekIds = (weekData ?? []).map((w: { id: string }) => w.id)

      if (weekIds.length > 0) {
        const [
          { data: sessionData },
          { data: volData },
        ] = await Promise.all([
          supabase.from('sessions').select('*').in('week_id', weekIds),
          supabase.from('week_volume_summary').select('*').in('week_id', weekIds),
        ])

        sessions = sessionData ?? []
        volumeSummaries = volData ?? []

        const sessionIds = (sessionData ?? []).map((s: { id: string }) => s.id)

        if (sessionIds.length > 0) {
          const { data: blockData } = await supabase
            .from('blocks')
            .select('*')
            .in('session_id', sessionIds)

          blocks = blockData ?? []

          const blockIds = (blockData ?? []).map((b: { id: string }) => b.id)

          if (blockIds.length > 0) {
            const { data: setData } = await supabase
              .from('sets')
              .select('*')
              .in('block_id', blockIds)

            sets = setData ?? []
          }
        }
      }
    }

    const exportData = {
      version: 1,
      exported_at: new Date().toISOString(),
      effort_categories: categories,
      years,
      weeks,
      sessions,
      blocks,
      sets,
      week_volume_summary: volumeSummaries,
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `trailblazer-swim-export-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)

    setStatus('Export complete!')
    setTimeout(() => setStatus(null), 3000)
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return

    setImporting(true)
    setStatus('Importing...')

    try {
      const text = await file.text()
      const data = JSON.parse(text)

      if (data.version !== 1) {
        setStatus('Unsupported export format')
        setImporting(false)
        return
      }

      // Import in order: categories, years, weeks, sessions, blocks, sets
      if (data.effort_categories?.length > 0) {
        const rows = data.effort_categories.map((c: Record<string, unknown>) => ({ ...c, user_id: user.id }))
        await supabase.from('effort_categories').upsert(rows)
      }

      if (data.years?.length > 0) {
        const rows = data.years.map((y: Record<string, unknown>) => ({ ...y, user_id: user.id }))
        await supabase.from('years').upsert(rows)
      }

      if (data.weeks?.length > 0) {
        await supabase.from('weeks').upsert(data.weeks)
      }

      if (data.sessions?.length > 0) {
        await supabase.from('sessions').upsert(data.sessions)
      }

      if (data.blocks?.length > 0) {
        await supabase.from('blocks').upsert(data.blocks)
      }

      if (data.sets?.length > 0) {
        await supabase.from('sets').upsert(data.sets)
      }

      if (data.week_volume_summary?.length > 0) {
        await supabase.from('week_volume_summary').upsert(data.week_volume_summary)
      }

      setStatus('Import complete! Refresh to see changes.')
    } catch {
      setStatus('Import failed. Check file format.')
    }

    setImporting(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <button
          onClick={handleExport}
          className="px-4 py-2 text-sm bg-[#00263E] text-white rounded-lg hover:bg-[#003a5c] transition-colors"
        >
          Export JSON
        </button>

        <label className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer">
          {importing ? 'Importing...' : 'Import JSON'}
          <input
            type="file"
            accept=".json"
            onChange={handleImport}
            disabled={importing}
            className="hidden"
          />
        </label>
      </div>

      {status && (
        <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
          {status}
        </div>
      )}
    </div>
  )
}
