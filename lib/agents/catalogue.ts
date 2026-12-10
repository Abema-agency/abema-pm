// lib/agents/catalogue.ts
// Catalogue ABEMA PM : 57 agents, 9 pôles, 6 étapes.
// equipe.json est produit par docs/maquettes/source/build.mjs à partir du catalogue des plugins.
import data from './equipe.json'

export type Statut = 'A' | 'D' | 'N'

export type Agent = {
  id: string
  nom: string
  famille: string
  etape: string
  statut: Statut
  skill: string | null
  mission: string
  entrees: string[]
  etapes: string[]
  sorties: string[]
  regles: string[]
  declencheurs: string[]
  pmbok: string[]
  horsPm: string | null
}

export type Pole = {
  id: string
  nom: string
  chef: string
  genre: string
  role: string
  couleur: string
  pitch: string
  agents: string[]
}

export type Etape = { id: string; nom: string; objet: string }
export type Raccourci = { label: string; agents: string[] }
export type Profil = 'tous' | 'opc'

type EquipeData = {
  meta: { catalogue: string; dateCatalogue: string; genere: string }
  etapes: Etape[]
  agents: Agent[]
  poles: Pole[]
  routage: { q: string; agents: string[] }[]
  raccourcis: Record<Profil, Raccourci[]>
  liens: [string, string][]
}

const D = data as unknown as EquipeData

export const AGENTS: Agent[] = D.agents
export const POLES: Pole[] = D.poles
export const ETAPES: Etape[] = D.etapes
export const RACCOURCIS = D.raccourcis
export const CATALOGUE_META = D.meta

export const STATUT_LABEL: Record<Statut, string> = { A: 'Actif', D: 'Bientôt', N: 'Nouveau' }

const agentsById = new Map(AGENTS.map((a) => [a.id, a]))
const poleByAgent = new Map<string, Pole>()
for (const p of POLES) for (const id of p.agents) poleByAgent.set(id, p)
const etapesById = new Map(ETAPES.map((e) => [e.id, e]))

export function getAgent(id: string): Agent | undefined {
  return agentsById.get(id)
}

export function poleOf(agentId: string): Pole {
  const p = poleByAgent.get(agentId)
  if (!p) throw new Error(`Agent sans pôle : ${agentId}`)
  return p
}

export function etapeOf(agent: Agent): Etape | undefined {
  return etapesById.get(agent.etape)
}

export function amontOf(agentId: string): Agent[] {
  return D.liens.filter((l) => l[1] === agentId).map((l) => agentsById.get(l[0])).filter((a): a is Agent => !!a)
}

export function avalOf(agentId: string): Agent[] {
  return D.liens.filter((l) => l[0] === agentId).map((l) => agentsById.get(l[1])).filter((a): a is Agent => !!a)
}

// ── Recherche par besoin ──────────────────────────────────────────────

const norm = (s: string) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const STOP = new Set(
  'les des une pour avec dans sur mon mes que qui est faire fais veux veut besoin comment quel quelle notre nos cet cette aux nous vous votre vos son ses leur par pas plus tout tous'.split(' ')
)

const tokens = (q: string) =>
  norm(q)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP.has(t))
    .map((t) => {
      const r = t.replace(/(er|ez|ent|ons|es|e|s|x)$/, '')
      return t.length > 5 && r.length >= 4 ? r : t
    })

const index = AGENTS.map((a) => ({
  id: a.id,
  k1: norm([a.nom, ...a.declencheurs, ...a.sorties].join(' | ')),
  k2: norm([a.mission, a.famille, ...a.entrees].join(' | ')),
}))
const routes = D.routage.map((r) => ({ h: norm(r.q), agents: r.agents }))

export function chercher(q: string, max = 6): Agent[] {
  const ts = tokens(q)
  if (!ts.length) return []
  const sc = new Map<string, number>()
  const add = (id: string, n: number) => sc.set(id, (sc.get(id) || 0) + n)
  for (const a of index) {
    for (const t of ts) {
      if (a.k1.includes(t)) add(a.id, 3)
      else if (a.k2.includes(t)) add(a.id, 1)
    }
  }
  for (const r of routes) {
    let m = 0
    for (const t of ts) if (r.h.includes(t)) m++
    if (m) r.agents.forEach((id, i) => add(id, m * 4 - (i ? 1 : 0)))
  }
  return [...sc]
    .sort((x, y) => y[1] - x[1])
    .slice(0, max)
    .map(([id]) => agentsById.get(id))
    .filter((a): a is Agent => !!a)
}
