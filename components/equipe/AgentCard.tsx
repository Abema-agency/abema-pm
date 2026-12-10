// components/equipe/AgentCard.tsx
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { STATUT_LABEL, etapeOf, poleOf, type Agent } from '@/lib/agents/catalogue'

export function AgentCard({ agent }: { agent: Agent }) {
  const pole = poleOf(agent.id)
  const etape = etapeOf(agent)
  return (
    <Link
      href={`/dashboard/equipe/${agent.id}`}
      className="group flex flex-col gap-3 rounded-xl border border-white/10 bg-brand-mid p-4 transition-colors hover:border-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber"
      style={{ ['--c' as string]: pole.couleur }}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-display text-lg font-bold"
          style={{ background: 'color-mix(in srgb, var(--c) 16%, transparent)', color: 'var(--c)' }}
        >
          {agent.id.slice(3)}
        </span>
        <span className="min-w-0">
          <span className="block text-[15px] font-bold leading-snug text-brand-cream">{agent.nom}</span>
          <span className="block text-xs text-brand-stone">
            {agent.id} · Pôle {pole.nom}
          </span>
        </span>
      </div>
      <p className="line-clamp-3 text-sm leading-relaxed text-brand-sand">{agent.mission}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <span className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-brand-sand">{STATUT_LABEL[agent.statut]}</span>
          {etape && <span className="rounded-full border border-white/10 px-2 py-0.5 text-brand-stone">{etape.nom}</span>}
        </span>
        <span className="flex items-center gap-1 text-xs font-semibold text-brand-amber">
          Confier une mission
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
