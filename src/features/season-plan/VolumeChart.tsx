import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { EffortCategory, Week, WeekVolumeSummary } from '../../lib/types'

interface VolumeChartProps {
  weeks: Week[]
  volumeSummaries: WeekVolumeSummary[]
  categories: EffortCategory[]
}

export default function VolumeChart({ weeks, volumeSummaries, categories }: VolumeChartProps) {
  const chartData = useMemo(() => {
    return weeks.map(week => {
      const entry: Record<string, number | string> = {
        week: week.week_number,
        label: `Wk ${week.week_number}`,
      }

      for (const cat of categories) {
        const summary = volumeSummaries.find(
          vs => vs.week_id === week.id && vs.effort_category_id === cat.id,
        )
        entry[cat.id] = summary?.total_yardage ?? 0
      }

      return entry
    })
  }, [weeks, volumeSummaries, categories])

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10 }}
            interval={3}
          />
          <YAxis
            tick={{ fontSize: 10 }}
            tickFormatter={v => `${(v as number / 1000).toFixed(0)}k`}
            domain={[0, 80000]}
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload) return null

              const total = payload.reduce((sum, p) => sum + (p.value as number), 0)

              return (
                <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
                  <div className="font-semibold mb-2">{label}</div>
                  {payload.filter(p => (p.value as number) > 0).map(p => {
                    const cat = categories.find(c => c.id === p.dataKey)
                    const pct = total > 0 ? ((p.value as number / total) * 100).toFixed(1) : '0'
                    return (
                      <div key={p.dataKey} className="flex items-center gap-2 py-0.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: p.color as string }}
                        />
                        <span className="flex-1">{cat?.name ?? p.dataKey}</span>
                        <span className="font-medium tabular-nums">
                          {(p.value as number).toLocaleString()}
                        </span>
                        <span className="text-gray-400 text-xs">{pct}%</span>
                      </div>
                    )
                  })}
                  <div className="mt-2 pt-2 border-t border-gray-200 flex justify-between font-semibold">
                    <span>Total</span>
                    <span>{total.toLocaleString()}</span>
                  </div>
                </div>
              )
            }}
          />
          {categories.map(cat => (
            <Bar
              key={cat.id}
              dataKey={cat.id}
              stackId="volume"
              fill={cat.color}
              name={cat.name}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
