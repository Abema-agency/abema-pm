// components/equipe/EquipeClient.tsx
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, FolderCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AGENTS, POLES, RACCOURCIS, chercher, getAgent, type Agent } from '@/lib/agents/catalogue'
import { MISSION_STATUS_LABEL, type MissionStatus } from '@/lib/agents/types'
import { AgentCard } from './AgentCard'

type MissionApercu = { id: string; agent_id: string; status: MissionStatus; request: string; created_at: string }

type Props = {
  missions: MissionApercu[]
  baseReady: boolean
}

export function EquipeClient({ missions, baseReady }: Props) {
  const [q, setQ] = useState('')
  const [chip, setChip] = useState<number | null>(null)
  const [poleId, setPoleId] = useState<string>(POLES[0].id)

  const resultats: Agent[] = useMemo(() => {
    if (chip !== null) {
      return RACCOURCIS.tous[chip].agents.map((id) => getAgent(id)).filter((a): a is Agent => !!a)
    }
    return chercher(q)
  }, [q, chip])

  const pole = POLES.find((p) => p.id === poleId) ?? POLES[0]
  const agentsDuPole = pole.agents.map((id) => getAgent(id)).filter((a): a is Agent => !!a)
  const aValider = missions.filter((m) => m.status === 'to_validate').length

  return (
    <div className="min-h-full bg-brand-dark text-brand-cream">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-8 sm:px-8 sm:py-10">
        {/* Besoin */}
        <section aria-labelledby="titre-besoin" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-amber">Votre équipe · {AGENTS.length} agents</p>
              <h1 id="titre-besoin" className="mt-1 font-display text-4xl font-bold leading-none sm:text-5xl">
                Que voulez-vous faire ?
              </h1>
            </div>
            <Link
              href="/dashboard/equipe/missions"
              className="flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-sm font-semibold text-brand-cream transition-colors hover:border-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber"
            >
              <FolderCheck className="h-4 w-4" aria-hidden="true" />
              Mes missions
              {aValider > 0 && (
                <span className="rounded-full bg-brand-amber px-1.5 text-xs font-bold text-brand-dark">{aValider} à valider</span>
              )}
            </Link>
          </div>

          {!baseReady && (
            <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-brand-cream">
              Le dépôt de documents et les missions seront actifs dès que la base de données sera mise à jour.
            </p>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-stone" aria-hidden="true" />
            <label htmlFor="besoin" className="sr-only">Votre besoin</label>
            <input
              id="besoin"
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setChip(null)
              }}
              placeholder="Exemple : mon client veut modifier la commande"
              className="h-14 w-full rounded-xl border border-white/15 bg-brand-mid pl-12 pr-4 text-base text-brand-cream placeholder:text-brand-stone focus:border-brand-amber focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {RACCOURCIS.tous.map((r, i) => (
              <button
                key={r.label}
                type="button"
                aria-pressed={chip === i}
                onClick={() => {
                  setChip(chip === i ? null : i)
                  setQ('')
                }}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber',
                  chip === i
                    ? 'border-brand-amber bg-brand-amber font-semibold text-brand-dark'
                    : 'border-white/15 text-brand-sand hover:border-white/30 hover:text-brand-cream'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div aria-live="polite">
            {resultats.length > 0 && (
              <>
                <p className="mb-3 text-sm text-brand-sand">
                  Salma, directrice de projet, vous propose {resultats.length > 1 ? `ces ${resultats.length} agents` : 'cet agent'} :
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {resultats.map((a) => (
                    <AgentCard key={a.id} agent={a} />
                  ))}
                </div>
              </>
            )}
            {q.trim().length > 2 && chip === null && resultats.length === 0 && (
              <p className="text-sm text-brand-sand">
                Aucun agent ne ressort pour ce besoin. Essayez avec d&apos;autres mots, ou parcourez les pôles ci-dessous.
              </p>
            )}
          </div>
        </section>

        {/* Organisation */}
        <section aria-labelledby="titre-poles" className="flex flex-col gap-5">
          <div>
            <h2 id="titre-poles" className="font-display text-3xl font-bold leading-none">L&apos;organisation</h2>
            <p className="mt-2 max-w-2xl text-sm text-brand-sand">
              Une direction et huit pôles. Chaque responsable répond de ses agents. Choisissez un pôle pour voir son équipe.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3" role="tablist" aria-label="Pôles">
            {POLES.map((p) => {
              const actif = p.id === pole.id
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={actif}
                  onClick={() => setPoleId(p.id)}
                  style={{ ['--c' as string]: p.couleur }}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border bg-brand-mid p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber',
                    actif ? 'border-[var(--c)]' : 'border-white/10 hover:border-white/25'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-xl font-bold"
                    style={{ background: 'color-mix(in srgb, var(--c) 18%, transparent)', color: 'var(--c)' }}
                  >
                    {p.chef[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-brand-cream">{p.chef}</span>
                    <span className="block truncate text-xs text-brand-sand">{p.role}</span>
                  </span>
                  <span className="shrink-0 text-right text-xs text-brand-stone">
                    <span className="block font-display text-xl font-bold leading-none" style={{ color: 'var(--c)' }}>
                      {p.agents.length}
                    </span>
                    {p.agents.length > 1 ? 'agents' : 'agent'}
                  </span>
                </button>
              )
            })}
          </div>

          <div role="tabpanel" className="flex flex-col gap-4 rounded-2xl border border-white/10 p-4 sm:p-5" style={{ ['--c' as string]: pole.couleur }}>
            <div>
              <h3 className="font-display text-2xl font-bold leading-none" style={{ color: 'var(--c)' }}>
                Pôle {pole.nom}
              </h3>
              <p className="mt-1.5 text-sm text-brand-sand">
                {pole.chef}, {pole.role.toLowerCase()}. {pole.pitch}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {agentsDuPole.map((a) => (
                <AgentCard key={a.id} agent={a} />
              ))}
            </div>
          </div>
        </section>

        {/* Dernières missions */}
        {missions.length > 0 && (
          <section aria-labelledby="titre-missions" className="flex flex-col gap-4">
            <h2 id="titre-missions" className="font-display text-3xl font-bold leading-none">Dernières missions</h2>
            <ul className="flex flex-col divide-y divide-white/10 rounded-xl border border-white/10">
              {missions.map((m) => {
                const a = getAgent(m.agent_id)
                return (
                  <li key={m.id}>
                    <Link
                      href={`/dashboard/equipe/${m.agent_id}?mission=${m.id}`}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-brand-amber"
                    >
                      <span className="w-40 shrink-0 text-sm font-semibold text-brand-cream">{a ? a.nom : m.agent_id}</span>
                      <span className="min-w-0 flex-1 truncate text-sm text-brand-sand">{m.request}</span>
                      <span className="text-xs text-brand-stone">{new Date(m.created_at).toLocaleDateString('fr-FR')}</span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-xs font-semibold',
                          m.status === 'to_validate' && 'bg-brand-amber text-brand-dark',
                          m.status === 'validated' && 'bg-emerald-500/15 text-emerald-300',
                          m.status === 'failed' && 'bg-red-500/15 text-red-300',
                          m.status === 'running' && 'bg-white/10 text-brand-sand'
                        )}
                      >
                        {MISSION_STATUS_LABEL[m.status]}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
