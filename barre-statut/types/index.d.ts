export type Limite = { pourcent: number; finLe: string | null }

export type Statut = {
  modele: string
  dossier: string
  branche: string | null
  contexte: number | null
  limite5h: Limite | null
  limite7j: Limite | null
}

declare module 'claude-code' {
  interface PluginState {
    'barre-statut': { statut: Statut | null }
  }
}
