// app/(app)/dashboard/equipe/missions/page.tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getAgent, poleOf } from '@/lib/agents/catalogue'
import type { MissionStatus } from '@/lib/agents/types'

export const metadata = { title: 'Mes missions · Abema PM' }

const COLONNES: { statut: MissionStatus; titre: string; vide: string }[] = [
  { statut: 'to_validate', titre: 'À valider', vide: 'Rien à valider.' },
  { statut: 'validated', titre: 'Validé', vide: 'Aucune mission validée.' },
  { statut: 'failed', titre: 'À relancer', vide: 'Aucun échec.' },
]

export default async function MissionsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data, error } = await supabase
    .from('agent_missions')
    .select('id, agent_id, status, request, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  const missions = data ?? []

  return (
    <div className="min-h-full bg-brand-dark text-brand-cream">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-8 sm:px-8 sm:py-10">
        <Link
          href="/dashboard/equipe"
          className="flex w-fit items-center gap-1.5 text-sm text-brand-sand transition-colors hover:text-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Toute l&apos;équipe
        </Link>
        <div>
          <h1 className="font-display text-4xl font-bold leading-none sm:text-5xl">Mes missions</h1>
          <p className="mt-2 text-sm text-brand-sand">
            Chaque mission attend votre validation. Ouvrez-la pour lire le résumé et télécharger les fichiers.
          </p>
        </div>

        {error && (
          <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            Les missions seront actives dès que la base de données sera mise à jour.
          </p>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {COLONNES.map((c) => {
            const liste = missions.filter((m) => m.status === c.statut)
            return (
              <section key={c.statut} aria-label={c.titre} className="flex flex-col gap-3 rounded-2xl border border-white/10 p-4">
                <h2 className="flex items-baseline justify-between font-display text-2xl font-bold leading-none">
                  {c.titre}
                  <span className="font-sans text-sm font-normal text-brand-stone">{liste.length}</span>
                </h2>
                {liste.length === 0 && <p className="text-sm text-brand-stone">{c.vide}</p>}
                <ul className="flex flex-col gap-2.5">
                  {liste.map((m) => {
                    const agent = getAgent(m.agent_id)
                    const couleur = agent ? poleOf(agent.id).couleur : '#F59E0B'
                    return (
                      <li key={m.id}>
                        <Link
                          href={`/dashboard/equipe/${m.agent_id}?mission=${m.id}`}
                          className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-brand-mid p-3.5 transition-colors hover:border-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber"
                        >
                          <span className="text-xs font-bold" style={{ color: couleur }}>
                            {m.agent_id} · {agent?.nom ?? 'Agent'}
                          </span>
                          <span className="line-clamp-3 text-sm text-brand-cream">{m.request}</span>
                          <span className="text-xs text-brand-stone">{new Date(m.created_at).toLocaleDateString('fr-FR')}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
