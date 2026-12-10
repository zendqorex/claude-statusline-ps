import { atom, read, update } from 'claude-code'
import type { EngineInterface as Api, Register, SessionRateLimit } from 'claude-code'

import type { Limite, Statut } from '../types'

const statut = atom({ plugin: 'barre-statut', key: 'statut' } as const, null)

const CASES = 10

function limite(limites: readonly SessionRateLimit[], type: string): Limite | null {
  const l = limites.find(x => x.kind === type)
  return l === undefined ? null : { pourcent: l.percentUsed, finLe: l.resetsAt ?? null }
}

async function brancheGit($: Api): Promise<string | null> {
  try {
    const r = await $.process.run(['git', 'branch', '--show-current'])
    const nom = r.stdout.trim()
    return r.exitCode === 0 && nom !== '' ? nom : null
  } catch {
    return null
  }
}

async function rafraichir($: Api): Promise<void> {
  const [modele, cwd, branche, usage] = await Promise.all([
    $.session.model(),
    $.session.cwd(),
    brancheGit($),
    $.session.usage(),
  ])
  const nouveau: Statut = {
    modele,
    dossier: cwd.split(/[\\/]/).filter(Boolean).pop() ?? cwd,
    branche,
    contexte: usage.context.percent ?? null,
    limite5h: limite(usage.rateLimits, 'five_hour'),
    limite7j: limite(usage.rateLimits, 'seven_day'),
  }
  await update($, statut, () => nouveau)
}

function couleur(valeur: number | null): string | undefined {
  if (valeur === null) return undefined
  if (valeur >= 80) return 'red'
  if (valeur >= 50) return 'yellow'
  return 'green'
}

const CASE_VIDE = '#454545'

function couleurCase(valeur: number | null): string {
  if (valeur !== null && valeur >= 80) return '#D9534F'
  if (valeur !== null && valeur >= 50) return '#E9B44C'
  return '#3FAE6A'
}

// « claude-opus-5-5 » devient « Opus 5.5 ».
function nomModele(id: string): string {
  const m = /^claude-([a-z]+)-(\d+)-(\d+)/.exec(id)
  if (m === null) return id
  const [, famille = '', majeur, mineur] = m
  return `${famille.charAt(0).toUpperCase()}${famille.slice(1)} ${majeur}.${mineur}`
}

function texte(valeur: number | null): string {
  return valeur === null ? 'n/a' : `${Math.round(valeur)}%`
}

// Temps restant avant la remise à zéro : « 4h21 », ou « 2j3h » au-delà d'un jour.
function restant(finLe: string | null, maintenant: number): string | null {
  if (finLe === null) return null
  const minutes = Math.max(0, Math.round((Date.parse(finLe) - maintenant) / 60000))
  if (Number.isNaN(minutes)) return null
  const jours = Math.floor(minutes / 1440)
  const heures = Math.floor((minutes % 1440) / 60)
  if (jours > 0) return `${jours}j${heures}h`
  return `${heures}h${String(minutes % 60).padStart(2, '0')}`
}

// Moment de la remise à zéro, à l'heure locale du poste : « 17:42 », ou « 04/11/26 02:43 » avec la date.
function heureReset(finLe: string | null, avecDate: boolean): string | null {
  if (finLe === null) return null
  const date = new Date(finLe)
  if (Number.isNaN(date.getTime())) return null
  const deux = (n: number): string => String(n).padStart(2, '0')
  const heure = `${deux(date.getHours())}:${deux(date.getMinutes())}`
  if (!avecDate) return heure
  return `${deux(date.getDate())}/${deux(date.getMonth() + 1)}/${deux(date.getFullYear() % 100)} ${heure}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    await rafraichir($)
    return r
  })

  on('session.measure', async ($, e, next) => {
    await rafraichir($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    await rafraichir($)
    return r
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // Le terminal a déjà sa status line : la barre ne s'affiche que dans l'app.
    if (e.surface === 'terminal') {
      return next(e)
    }
    const s = await read($, statut)
    if (e.props.hasSurvey || s === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const maintenant = await $.clock.now()

    const ligne = (
      icone: string,
      nom: string,
      valeur: number | null,
      finLe: string | null = null,
      avecHeure = false,
      avecDate = false,
    ) => {
      const pleines = valeur === null ? 0 : Math.min(CASES, Math.ceil((valeur / 100) * CASES))
      const reste = restant(finLe, maintenant)
      const heure = avecHeure ? heureReset(finLe, avecDate) : null
      return (
        <Box key={nom} flexDirection="row" gap={1}>
          <Text>
            {icone} {nom.padEnd(7)}
          </Text>
          {valeur !== null && valeur >= 80 && <Text>💀</Text>}
          <Text>
            <Text color={couleurCase(valeur)}>{'█'.repeat(pleines)}</Text>
            <Text color={CASE_VIDE}>{'█'.repeat(CASES - pleines)}</Text>
          </Text>
          <Text bold color={couleur(valeur)}>
            {texte(valeur)}
          </Text>
          {reste !== null && <Text dimColor>· {reste}{avecHeure ? ' reset' : ''}</Text>}
          {heure !== null && <Text dimColor>|</Text>}
          {heure !== null && <Text color="white">{heure}</Text>}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          <Text bold>🤖 {nomModele(s.modele)}</Text>
          <Text dimColor>│</Text>
          <Text color="blue">📁 {s.dossier}</Text>
          {s.branche !== null && <Text dimColor>│</Text>}
          {s.branche !== null && <Text color="green">🌿 {s.branche}</Text>}
        </Box>
        {ligne('🧠', 'Context', s.contexte)}
        {ligne('⏳', '5h', s.limite5h?.pourcent ?? null, s.limite5h?.finLe ?? null, true)}
        {ligne('📅', '7j', s.limite7j?.pourcent ?? null, s.limite7j?.finLe ?? null, true, true)}
      </Box>
    )
  })
}
