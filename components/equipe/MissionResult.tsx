// components/equipe/MissionResult.tsx
'use client'

import { Check, CircleAlert, Download, FileSpreadsheet, FileText, Presentation } from 'lucide-react'
import { cn } from '@/lib/utils'
import { parseMissionResult, type MissionResult as Resultat, type MissionStatus } from '@/lib/agents/types'
import { fichiersDe, type FichierMission } from '@/lib/agents/render/common'

export type MissionRow = {
  id: string
  agent_id: string
  project_id: string | null
  request: string
  status: MissionStatus
  document_names: string[]
  result: unknown
  error: string | null
  created_at: string
}

const ICONE: Record<FichierMission['type'], typeof FileText> = {
  pptx: Presentation,
  docx: FileText,
  xlsx: FileSpreadsheet,
}

const TEINTE: Record<FichierMission['type'], string> = {
  pptx: 'text-orange-300',
  docx: 'text-blue-300',
  xlsx: 'text-emerald-300',
}

function lire(result: unknown): Resultat | null {
  try {
    return parseMissionResult(result)
  } catch {
    return null
  }
}

type Props = {
  mission: MissionRow
  onValider: (id: string) => void
  validation: boolean
}

export function MissionResult({ mission, onValider, validation }: Props) {
  if (mission.status === 'failed') {
    return (
      <div role="alert" className="flex gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-brand-cream">
        <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden="true" />
        <div>
          <p className="font-semibold">La mission n&apos;a pas abouti.</p>
          <p className="mt-1 text-brand-sand">{mission.error ?? 'Relancez-la.'}</p>
        </div>
      </div>
    )
  }

  const r = lire(mission.result)
  if (!r) {
    return <p className="text-sm text-brand-sand">Le résultat de cette mission n&apos;est pas lisible.</p>
  }

  const s = r.synthese
  const fichiers = fichiersDe(r, mission.agent_id, new Date(mission.created_at))
  const valide = mission.status === 'validated'

  return (
    <article className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-brand-mid p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-amber">Résultat de la mission</p>
          <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-brand-cream">{s.titre}</h3>
          <p className="mt-1 text-xs text-brand-stone">
            Demandé le {new Date(mission.created_at).toLocaleDateString('fr-FR')}
            {mission.document_names.length > 0 && ` · ${mission.document_names.length} document${mission.document_names.length > 1 ? 's' : ''} lu${mission.document_names.length > 1 ? 's' : ''}`}
          </p>
        </div>
        {valide ? (
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-300">
            <Check className="h-4 w-4" aria-hidden="true" /> Validé
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onValider(mission.id)}
            disabled={validation}
            className="flex items-center gap-1.5 rounded-lg bg-brand-amber px-4 py-2 text-sm font-bold text-brand-dark transition-colors hover:bg-brand-amber-dark disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cream"
          >
            <Check className="h-4 w-4" aria-hidden="true" /> Valider
          </button>
        )}
      </header>

      <p className="border-l-4 border-brand-amber bg-white/5 px-4 py-3 text-lg font-semibold leading-snug text-brand-cream">
        {s.message_cle}
      </p>

      {s.chiffres.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {s.chiffres.slice(0, 4).map((c, i) => (
            <div key={i} className="rounded-xl border border-white/10 p-3.5">
              <dd className="font-display text-2xl font-bold leading-tight text-brand-amber">{c.valeur}</dd>
              <dt className="mt-1 text-xs text-brand-sand">{c.libelle}</dt>
            </div>
          ))}
        </dl>
      )}

      {/* Fichiers */}
      <section aria-label="Fichiers à télécharger" className="flex flex-col gap-2.5">
        <h4 className="text-sm font-bold text-brand-cream">Vos fichiers</h4>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {fichiers.map((f) => {
            const Icone = ICONE[f.type]
            return (
              <li key={f.cle} className={cn(f.cle === 'synthese' && 'sm:col-span-2')}>
                <a
                  href={`/api/agents/missions/${mission.id}/download?fichier=${f.cle}`}
                  download={f.nomFichier}
                  className={cn(
                    'flex h-full items-center gap-3 rounded-xl border p-3.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber',
                    f.cle === 'synthese' ? 'border-brand-amber/60 bg-brand-amber/10 hover:bg-brand-amber/15' : 'border-white/10 hover:border-white/25'
                  )}
                >
                  <Icone className={cn('h-7 w-7 shrink-0', TEINTE[f.type])} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-brand-cream">
                      {f.titre} <span className="font-normal text-brand-stone">· {f.typeLabel}</span>
                    </span>
                    <span className="line-clamp-2 text-xs text-brand-sand">{f.resume}</span>
                  </span>
                  <Download className="h-4 w-4 shrink-0 text-brand-sand" aria-hidden="true" />
                </a>
              </li>
            )
          })}
        </ul>
        {!valide && (
          <p className="text-xs text-brand-stone">
            Les fichiers portent la mention « Projet à valider ». Après votre validation, ils portent « Validé par le dirigeant ».
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {s.constats.length > 0 && <Bloc titre="Ce qu'il faut retenir" items={s.constats} />}
        {s.alertes.length > 0 && <Bloc titre="Points de vigilance" items={s.alertes} teinte="text-red-300" />}
        {s.decisions.length > 0 && <Bloc titre="Vos décisions" items={s.decisions} teinte="text-brand-amber" />}
        {r.manques.length > 0 && <Bloc titre="Ce qui a manqué" items={r.manques} teinte="text-brand-stone" />}
      </div>

      {s.prochaines_etapes.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h4 className="text-sm font-bold text-brand-cream">Prochaines étapes</h4>
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="bg-white/5 text-xs text-brand-sand">
                <tr>
                  <th scope="col" className="px-3.5 py-2 font-semibold">Action</th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">Responsable</th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">Échéance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {s.prochaines_etapes.map((a, i) => (
                  <tr key={i}>
                    <td className="px-3.5 py-2 text-brand-cream">{a.action}</td>
                    <td className="px-3.5 py-2 text-brand-sand">{a.responsable}</td>
                    <td className="whitespace-nowrap px-3.5 py-2 text-brand-sand">{a.echeance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </article>
  )
}

function Bloc({ titre, items, teinte = 'text-brand-sand' }: { titre: string; items: string[]; teinte?: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h4 className={cn('text-sm font-bold', teinte === 'text-brand-sand' ? 'text-brand-cream' : teinte)}>{titre}</h4>
      <ul className="flex flex-col gap-1.5 text-sm leading-relaxed text-brand-sand">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden="true" className={cn('mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current', teinte)} />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
