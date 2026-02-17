import { v4 as uuidv4 } from 'uuid'
import type { BlockWithSets, SessionWithBlocks, SetEntry } from '../lib/types'

interface ParsedSet {
  reps: number
  distance: number
  numSets: number
  description: string
  stroke: string | null
  interval: string | null
}

interface ParsedBlock {
  label: string
  effortHint: string | null
  sets: ParsedSet[]
}

const EFFORT_KEYWORDS: Record<string, string[]> = {
  Recovery: ['warm up', 'warm-up', 'warmup', 'cool down', 'cool-down', 'cooldown', 'easy', 'loosen', 'recovery'],
  Endurance: ['aerobic', 'endurance', 'distance', 'steady', 'moderate', 'pull set'],
  Threshold: ['threshold', 'tempo', 'main set', 'main', 'pace work', 'build', 'descend'],
  'Race Pace': ['race pace', 'race', 'event pace', 'goal pace', 'broken'],
  Max: ['all out', 'sprint', 'max', 'fast', 'power'],
}

function inferEffort(text: string): string | null {
  const lower = text.toLowerCase()

  for (const [effort, keywords] of Object.entries(EFFORT_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) return effort
    }
  }

  return null
}

const SET_PATTERN = /(\d+)\s*x\s*(\d+)/gi
const MULTI_SET_PATTERN = /\((\d+)\s*(?:sets?|rounds?|times?)\)/i
const INTERVAL_PATTERN = /(?:on|@|interval)\s*([\d:]+)/i
const STROKE_PATTERN = /\b(free(?:style)?|back(?:stroke)?|breast(?:stroke)?|fly|butterfly|im|choice|kick|pull|drill)\b/i

const STROKE_MAP: Record<string, string> = {
  free: 'Free',
  freestyle: 'Free',
  back: 'Back',
  backstroke: 'Back',
  breast: 'Breast',
  breaststroke: 'Breast',
  fly: 'Fly',
  butterfly: 'Fly',
  im: 'IM',
  choice: 'Choice',
  kick: 'Kick',
  pull: 'Pull',
  drill: 'Drill',
}

function parseLine(line: string): ParsedSet | null {
  const setMatch = SET_PATTERN.exec(line)
  SET_PATTERN.lastIndex = 0

  if (!setMatch) return null

  const reps = parseInt(setMatch[1])
  const distance = parseInt(setMatch[2])

  const multiSetMatch = MULTI_SET_PATTERN.exec(line)
  const numSets = multiSetMatch ? parseInt(multiSetMatch[1]) : 1

  const intervalMatch = INTERVAL_PATTERN.exec(line)
  const interval = intervalMatch ? intervalMatch[1] : null

  const strokeMatch = STROKE_PATTERN.exec(line)
  const stroke = strokeMatch ? (STROKE_MAP[strokeMatch[1].toLowerCase()] ?? null) : null

  // Clean description: remove the parsed parts
  let description = line
    .replace(SET_PATTERN, '')
    .replace(MULTI_SET_PATTERN, '')
    .replace(INTERVAL_PATTERN, '')
    .trim()
    .replace(/^[-–—•]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()

  // Reset lastIndex after replace
  SET_PATTERN.lastIndex = 0

  return {
    reps,
    distance,
    numSets,
    description: description || `${reps}x${distance}`,
    stroke,
    interval,
  }
}

export function parseWorkoutText(text: string): ParsedBlock[] {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  const blocks: ParsedBlock[] = []
  let currentBlock: ParsedBlock | null = null

  for (const line of lines) {
    const parsed = parseLine(line)

    if (parsed) {
      if (!currentBlock) {
        currentBlock = { label: '', effortHint: null, sets: [] }
      }
      currentBlock.sets.push(parsed)
    } else {
      // This line is a block header
      if (currentBlock && currentBlock.sets.length > 0) {
        blocks.push(currentBlock)
      }
      currentBlock = {
        label: line.replace(/^[-–—•#*]\s*/, '').trim(),
        effortHint: inferEffort(line),
        sets: [],
      }
    }
  }

  if (currentBlock && currentBlock.sets.length > 0) {
    blocks.push(currentBlock)
  }

  return blocks
}

export function parsedBlocksToSessions(
  parsedBlocks: ParsedBlock[],
  weekId: string,
  dateStr: string,
  categoryMap: Map<string, string>, // effortName -> categoryId
  startSortOrder: number,
): SessionWithBlocks[] {
  const session: SessionWithBlocks = {
    id: uuidv4(),
    week_id: weekId,
    name: 'Pasted Workout',
    date: dateStr,
    sort_order: startSortOrder,
    blocks: parsedBlocks.map((pb, blockIndex): BlockWithSets => {
      const categoryId = pb.effortHint ? (categoryMap.get(pb.effortHint) ?? null) : null

      return {
        id: uuidv4(),
        session_id: '', // Will be set after session creation
        effort_category_id: categoryId,
        label: pb.label || null,
        sort_order: blockIndex,
        sets: pb.sets.map((ps, setIndex): SetEntry => ({
          id: uuidv4(),
          block_id: '',
          reps: ps.reps,
          distance: ps.distance,
          unit: 'yards',
          num_sets: ps.numSets,
          description: ps.description,
          stroke: ps.stroke,
          interval: ps.interval,
          total_yardage: ps.reps * ps.distance * ps.numSets,
          sort_order: setIndex,
        })),
      }
    }),
  }

  // Fix back-references
  for (const block of session.blocks) {
    block.session_id = session.id
    for (const set of block.sets) {
      set.block_id = block.id
    }
  }

  return [session]
}
