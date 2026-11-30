export type Meter = { percent: number; resetsAt?: string }

export type Snapshot = {
  model: string
  folder: string
  branch: string | null
  ctx: number | null
  fiveHour: Meter | null
  sevenDay: Meter | null
}

declare module 'claude-code' {
  interface PluginState {
    'statusline-desktop': { snap: Snapshot | null }
  }
}
