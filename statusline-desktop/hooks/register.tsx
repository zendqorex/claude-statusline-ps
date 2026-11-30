import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Meter, Snapshot } from '../types'

const snap = atom({ plugin: 'statusline-desktop', key: 'snap' } as const, null)

const GREEN = '#5faf5f'
const ORANGE = '#ff8700'
const RED = '#d75f5f'
const DIM = '#444444'
const BLUE = '#5fafff'
const GRAY = '#8a8a8a'

const levelColor = (p: number) => (p >= 80 ? RED : p >= 50 ? ORANGE : GREEN)

const filled = (p: number) => {
  let n = Math.round(p / 10)
  if (n > 10) n = 10
  if (n < 0) n = 0
  if (p > 0 && n === 0) n = 1
  return n
}

const remaining = (resetsAt: string | undefined, now: number) => {
  if (!resetsAt) return null
  const t = Date.parse(resetsAt)
  if (Number.isNaN(t)) return null
  const mins = Math.floor((t - now) / 60000)
  if (mins <= 0) return '0h00'
  const hours = Math.floor(mins / 60)
  if (hours >= 24) return `${Math.floor(hours / 24)}j${hours % 24}h`
  return `${hours}h${String(mins % 60).padStart(2, '0')}`
}

const leaf = (dir: string) => {
  const parts = dir.split(/[\\/]+/).filter(Boolean)
  return parts[parts.length - 1] ?? dir
}

async function gitBranch($: EngineInterface, cwd: string): Promise<string | null> {
  try {
    const b = await $.process.run(['git', 'branch', '--show-current'], { cwd })
    if (b.exitCode === 0 && b.stdout.trim()) return b.stdout.trim()
    const h = await $.process.run(['git', 'rev-parse', '--short', 'HEAD'], { cwd })
    if (h.exitCode === 0 && h.stdout.trim()) return h.stdout.trim()
  } catch {
    // git absent: no branch
  }
  return null
}

async function refresh($: EngineInterface, withBranch: boolean) {
  const [usage, model, cwd] = await Promise.all([
    $.session.usage(),
    $.session.model(),
    $.session.cwd(),
  ])
  const prev = await read($, snap)
  const branch = withBranch || !prev ? await gitBranch($, cwd) : prev.branch
  const meter = (kind: string): Meter | null => {
    const w = usage.rateLimits.find(r => r.kind === kind)
    return w ? { percent: w.percentUsed, resetsAt: w.resetsAt } : null
  }
  const next: Snapshot = {
    model,
    folder: leaf(cwd),
    branch,
    ctx: usage.context.percent ?? null,
    fiveHour: meter('five_hour'),
    sevenDay: meter('seven_day'),
  }
  await update($, snap, () => next)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await refresh($, true).catch(() => undefined)
    return result
  })

  on('session.measure', async ($, e, next) => {
    await refresh($, false).catch(() => undefined)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($, true).catch(() => undefined)
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const s = await read($, snap)
    if (e.props.hasSurvey || s === null) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const now = await $.clock.now()

    const bar = (p: number) => {
      const n = filled(p)
      return (
        <Text>
          <Text color={levelColor(p)}>{'█'.repeat(n)}</Text>
          <Text color={DIM}>{'█'.repeat(10 - n)}</Text>
        </Text>
      )
    }

    const meterRow = (icon: string, label: string, m: Meter | null, skull: boolean) => {
      if (m === null) {
        return (
          <Text>
            {icon} <Text color={GRAY}>{label}</Text> <Text color={DIM}>n/a</Text>
          </Text>
        )
      }
      const rem = remaining(m.resetsAt, now)
      return (
        <Text>
          {icon} <Text bold>{label}</Text> {skull && m.percent >= 80 ? '💀 ' : ''}
          {bar(m.percent)} <Text color={levelColor(m.percent)}>{Math.round(m.percent)}%</Text>
          {rem ? <Text color={GRAY}> · {rem}</Text> : null}
        </Text>
      )
    }

    return (
      <Box flexDirection="column">
        <Text>
          🤖 <Text bold>{s.model}</Text> <Text color={DIM}>│</Text> 📁{' '}
          <Text color={BLUE}>{s.folder}</Text>
          {s.branch ? (
            <Text>
              {' '}
              <Text color={DIM}>│</Text> 🌿 <Text color={GREEN}>{s.branch}</Text>
            </Text>
          ) : null}
        </Text>
        {s.ctx === null ? (
          <Text>
            🧠 <Text bold>ctx</Text> <Text color={DIM}>n/a</Text>
          </Text>
        ) : (
          <Text>
            🧠 <Text bold>ctx</Text> {bar(s.ctx)}{' '}
            <Text color={levelColor(s.ctx)}>{Math.round(s.ctx)}%</Text>
          </Text>
        )}
        {meterRow('⏳', '5h', s.fiveHour, false)}
        {meterRow('📅', '7j', s.sevenDay, true)}
      </Box>
    )
  })
}
