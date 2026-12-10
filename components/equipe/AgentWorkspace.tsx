// components/equipe/AgentWorkspace.tsx
'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, FileText, LoaderCircle, Play, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { STATUT_LABEL, type Agent, type Pole } from '@/lib/agents/catalogue'
import {
  ACCEPT_ATTR, ACCEPTED_LABEL, BUCKET, MAX_DEMANDE_CHARS, MAX_FILE_BYTES, MAX_FILES_PER_MISSION,
  isAccepted, nomSur, tailleLisible,
} from '@/lib/agents/limits'
import { MISSION_STATUS_LABEL } from '@/lib/agents/types'
import { MissionResult, type MissionRow } from './MissionResult'

export type DocumentRow = { id: string; name: string; storage_path: string; size_bytes: number; created_at: string }
export type ProjetOption = { id: string; name: string; sector: string | null }
type AgentLien = { id: string; nom: string }

type Props = {
  agent: Agent
  pole: Pole
  etapeNom: string | null
  amont: AgentLien[]
  aval: AgentLien[]
  userId: string
  projets: ProjetOption[]
  documentsInitiaux: DocumentRow[]
  missionsInitiales: MissionRow[]
  missionOuverte: string | null
  baseReady: boolean
}

type Phase = null | 'lecture' | 'redaction' | 'mise_en_forme'

const PHASES: { id: Exclude<Phase, null>; label: string }[] = [
  { id: 'lecture', label: 'Lecture des documents' },
  { id: 'redaction', label: 'Rédaction des livrables' },
  { id: 'mise_en_forme', label: 'Mise en forme' },
]

export function AgentWorkspace({
  agent, pole, etapeNom, amont, aval, userId, projets, documentsInitiaux, missionsInitiales, missionOuverte, baseReady,
}: Props) {
  const supabase = useMemo(() => createClient(), [])
  const [documents, setDocuments] = useState(documentsInitiaux)
  const [choisis, setChoisis] = useState<Set<string>>(() => new Set(documentsInitiaux.slice(0, MAX_FILES_PER_MISSION).map((d) => d.id)))
  const [envoi, setEnvoi] = useState(0)
  const [survol, setSurvol] = useState(false)
  const [demande, setDemande] = useState('')
  const [projetId, setProjetId] = useState('')
  const [chantier, setChantier] = useState(false)
  const [phase, setPhase] = useState<Phase>(null)
  const [ecrit, setEcrit] = useState(0)
  const [missions, setMissions] = useState(missionsInitiales)
  const [ouverte, setOuverte] = useState<string | null>(missionOuverte ?? missionsInitiales[0]?.id ?? null)
  const [validation, setValidation] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const enCours = phase !== null
  const projet = projets.find((p) => p.id === projetId)
  const estChantier = projet ? projet.sector === 'construction' : chantier
  const missionActive = missions.find((m) => m.id === ouverte) ?? null

  // ── Dépôt ───────────────────────────────────────────────────────────
  const deposer = useCallback(
    async (liste: FileList | File[]) => {
      const fichiers = Array.from(liste)
      if (!fichiers.length) return
      setEnvoi((n) => n + fichiers.length)
      for (const f of fichiers) {
        try {
          if (!isAccepted(f.name)) throw new Error(`« ${f.name} » : format non pris en charge. Formats acceptés : ${ACCEPTED_LABEL}.`)
          if (f.size === 0) throw new Error(`« ${f.name} » est vide.`)
          if (f.size > MAX_FILE_BYTES) throw new Error(`« ${f.name} » pèse ${tailleLisible(f.size)}. Le maximum est ${tailleLisible(MAX_FILE_BYTES)}.`)
          const chemin = `${userId}/${agent.id}/${crypto.randomUUID()}-${nomSur(f.name)}`
          const { error: e1 } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: f.type || undefined })
          if (e1) throw new Error(`« ${f.name} » n'a pas pu être déposé.`)
          const { data, error: e2 } = await supabase
            .from('agent_documents')
            .insert({ user_id: userId, agent_id: agent.id, name: f.name, storage_path: chemin, mime_type: f.type || null, size_bytes: f.size })
            .select('id, name, storage_path, size_bytes, created_at')
            .single()
          if (e2 || !data) {
            await supabase.storage.from(BUCKET).remove([chemin])
            throw new Error(`« ${f.name} » n'a pas pu être enregistré.`)
          }
          setDocuments((d) => [data, ...d])
          setChoisis((s) => (s.size >= MAX_FILES_PER_MISSION ? s : new Set(s).add(data.id)))
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Dépôt impossible.')
        } finally {
          setEnvoi((n) => n - 1)
        }
      }
    },
    [agent.id, supabase, userId]
  )

  async function retirer(doc: DocumentRow) {
    const { error } = await supabase.from('agent_documents').delete().eq('id', doc.id)
    if (error) {
      toast.error(`« ${doc.name} » n'a pas pu être retiré.`)
      return
    }
    await supabase.storage.from(BUCKET).remove([doc.storage_path])
    setDocuments((d) => d.filter((x) => x.id !== doc.id))
    setChoisis((s) => {
      const n = new Set(s)
      n.delete(doc.id)
      return n
    })
  }

  function basculer(id: string) {
    setChoisis((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else if (n.size < MAX_FILES_PER_MISSION) n.add(id)
      else toast.error(`Une mission prend ${MAX_FILES_PER_MISSION} documents au maximum.`)
      return n
    })
  }

  // ── Mission ─────────────────────────────────────────────────────────
  async function chargerMission(id: string) {
    const { data } = await supabase
      .from('agent_missions')
      .select('id, agent_id, project_id, request, status, document_names, result, error, created_at')
      .eq('id', id)
      .single()
    if (!data) return
    setMissions((m) => [data, ...m.filter((x) => x.id !== id)])
    setOuverte(id)
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  async function lancer() {
    if (enCours) return
    if (demande.trim().length < 10) {
      toast.error('Décrivez ce que vous attendez en une phrase au moins.')
      return
    }
    setPhase('lecture')
    setEcrit(0)
    let missionId: string | null = null
    try {
      const res = await fetch('/api/agents/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: agent.id,
          projectId: projetId || null,
          demande,
          documentIds: documents.filter((d) => choisis.has(d.id)).map((d) => d.id),
          chantier: estChantier,
        }),
      })
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error ?? 'La mission n\'a pas pu démarrer.')
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let reste = ''
      let erreur: string | null = null
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        reste += decoder.decode(value, { stream: true })
        const lignes = reste.split('\n')
        reste = lignes.pop() ?? ''
        for (const ligne of lignes) {
          if (!ligne.trim()) continue
          const ev = JSON.parse(ligne) as { type: string; etape?: Exclude<Phase, null>; caracteres?: number; missionId?: string; message?: string }
          if (ev.missionId) missionId = ev.missionId
          if (ev.type === 'etape' && ev.etape) setPhase(ev.etape)
          if (ev.type === 'redaction' && ev.caracteres) setEcrit(ev.caracteres)
          if (ev.type === 'erreur') erreur = ev.message ?? 'La mission a échoué.'
        }
      }
      if (erreur) toast.error(erreur)
      else {
        toast.success('Mission terminée. Les livrables sont prêts.')
        setDemande('')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'La mission a échoué.')
    } finally {
      setPhase(null)
      if (missionId) await chargerMission(missionId)
    }
  }

  async function valider(id: string) {
    setValidation(true)
    const { error } = await supabase
      .from('agent_missions')
      .update({ status: 'validated', validated_at: new Date().toISOString() })
      .eq('id', id)
    setValidation(false)
    if (error) {
      toast.error("La validation n'a pas été enregistrée.")
      return
    }
    setMissions((m) => m.map((x) => (x.id === id ? { ...x, status: 'validated' } : x)))
    toast.success('Mission validée.')
  }

  const nbChoisis = documents.filter((d) => choisis.has(d.id)).length

  return (
    <div className="min-h-full bg-brand-dark text-brand-cream" style={{ ['--c' as string]: pole.couleur }}>
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-8 sm:px-8 sm:py-10">
        <Link
          href="/dashboard/equipe"
          className="flex w-fit items-center gap-1.5 text-sm text-brand-sand transition-colors hover:text-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Toute l&apos;équipe
        </Link>

        <header className="flex flex-wrap items-start gap-4">
          <span
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-3xl font-bold"
            style={{ background: 'color-mix(in srgb, var(--c) 16%, transparent)', color: 'var(--c)' }}
          >
            {agent.id.slice(3)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--c)' }}>
              {agent.id} · Pôle {pole.nom} · {pole.chef}, {pole.role.toLowerCase()}
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold leading-none sm:text-5xl">{agent.nom}</h1>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-brand-sand">{agent.mission}</p>
            <p className="mt-3 flex flex-wrap gap-1.5 text-xs">
              <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-brand-sand">{STATUT_LABEL[agent.statut]}</span>
              {etapeNom && <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-brand-stone">Étape : {etapeNom}</span>}
            </p>
          </div>
        </header>

        {!baseReady && (
          <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            Le dépôt de documents et les missions seront actifs dès que la base de données sera mise à jour.
          </p>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-w-0 flex-col gap-8">
            {/* 1. Dépôt */}
            <section aria-labelledby="t-depot" className="flex flex-col gap-3">
              <Etape n={1} id="t-depot" titre="Déposez vos documents" aide={`${ACCEPTED_LABEL}. ${tailleLisible(MAX_FILE_BYTES)} par fichier.`} />
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setSurvol(true)
                }}
                onDragLeave={() => setSurvol(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setSurvol(false)
                  if (baseReady) void deposer(e.dataTransfer.files)
                }}
                className={cn(
                  'flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors',
                  survol ? 'border-brand-amber bg-brand-amber/10' : 'border-white/20 bg-brand-mid'
                )}
              >
                <Upload className="h-8 w-8 text-brand-sand" aria-hidden="true" />
                <p className="text-sm text-brand-sand">
                  Glissez vos fichiers ici. {agent.nom} les lit avant de travailler.
                </p>
                <button
                  type="button"
                  disabled={!baseReady}
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg border border-white/25 px-4 py-2 text-sm font-semibold text-brand-cream transition-colors hover:border-white/50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-amber"
                >
                  Choisir des fichiers
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept={ACCEPT_ATTR}
                  className="sr-only"
                  aria-label={`Déposer des documents pour ${agent.nom}`}
                  onChange={(e) => {
                    if (e.target.files) void deposer(e.target.files)
                    e.target.value = ''
                  }}
                />
                {envoi > 0 && (
                  <p role="status" className="flex items-center gap-2 text-sm text-brand-amber">
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Dépôt de {envoi} fichier{envoi > 1 ? 's' : ''}…
                  </p>
                )}
              </div>

              {documents.length > 0 ? (
                <ul className="flex flex-col divide-y divide-white/10 rounded-xl border border-white/10">
                  {documents.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 px-3.5 py-2.5">
                      <input
                        id={`doc-${d.id}`}
                        type="checkbox"
                        checked={choisis.has(d.id)}
                        onChange={() => basculer(d.id)}
                        className="h-4 w-4 shrink-0 accent-[#F59E0B]"
                      />
                      <FileText className="h-4 w-4 shrink-0 text-brand-stone" aria-hidden="true" />
                      <label htmlFor={`doc-${d.id}`} className="min-w-0 flex-1 cursor-pointer truncate text-sm text-brand-cream">
                        {d.name}
                      </label>
                      <span className="shrink-0 text-xs text-brand-stone">{tailleLisible(d.size_bytes)}</span>
                      <button
                        type="button"
                        onClick={() => void retirer(d)}
                        aria-label={`Retirer ${d.name}`}
                        className="shrink-0 rounded-md p-1.5 text-brand-stone transition-colors hover:bg-white/10 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-brand-amber"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-brand-sand">
                  <p className="font-semibold text-brand-cream">Ce qui l&apos;aide le plus :</p>
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {agent.entrees.map((e) => (
                      <li key={e} className="flex gap-2">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: 'var(--c)' }} />
                        {e}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {documents.length > 0 && (
                <p className="text-xs text-brand-stone">
                  {nbChoisis} document{nbChoisis > 1 ? 's' : ''} coché{nbChoisis > 1 ? 's' : ''} pour la prochaine mission ({MAX_FILES_PER_MISSION} au maximum).
                </p>
              )}
            </section>

            {/* 2. Demande */}
            <section aria-labelledby="t-demande" className="flex flex-col gap-3">
              <Etape n={2} id="t-demande" titre="Dites ce que vous attendez" aide="Une ou deux phrases suffisent." />
              <label htmlFor="demande" className="sr-only">Votre demande</label>
              <textarea
                id="demande"
                value={demande}
                onChange={(e) => setDemande(e.target.value.slice(0, MAX_DEMANDE_CHARS))}
                rows={4}
                placeholder={`Exemple : ${agent.declencheurs[0] ?? 'ce que vous voulez obtenir'}, à partir des documents déposés.`}
                className="w-full rounded-xl border border-white/15 bg-brand-mid p-3.5 text-base leading-relaxed text-brand-cream placeholder:text-brand-stone focus:border-brand-amber focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="projet" className="text-sm text-brand-sand">Projet</label>
                  <select
                    id="projet"
                    value={projetId}
                    onChange={(e) => setProjetId(e.target.value)}
                    className="h-9 max-w-[240px] rounded-lg border border-white/15 bg-brand-mid px-2.5 text-sm text-brand-cream focus:border-brand-amber focus:outline-none"
                  >
                    <option value="">Aucun projet précis</option>
                    {projets.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                {!projet && (
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-brand-sand">
                    <input type="checkbox" checked={chantier} onChange={(e) => setChantier(e.target.checked)} className="h-4 w-4 accent-[#F59E0B]" />
                    C&apos;est un chantier
                  </label>
                )}
              </div>
            </section>

            {/* 3. Lancer */}
            <section aria-labelledby="t-lancer" className="flex flex-col gap-3">
              <Etape n={3} id="t-lancer" titre="Lancez la mission" aide="Comptez une à trois minutes. Vous recevez un résumé PowerPoint et les livrables en Word ou Excel." />
              <button
                type="button"
                onClick={() => void lancer()}
                disabled={enCours || !baseReady}
                className="flex h-12 w-fit items-center gap-2 rounded-xl bg-brand-amber px-6 text-base font-bold text-brand-dark transition-colors hover:bg-brand-amber-dark disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cream"
              >
                {enCours ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
                {enCours ? 'Mission en cours…' : `Confier la mission à ${agent.nom}`}
              </button>
              {enCours && (
                <ol role="status" aria-live="polite" className="flex flex-col gap-1.5 text-sm">
                  {PHASES.map((p, i) => {
                    const courant = PHASES.findIndex((x) => x.id === phase)
                    return (
                      <li key={p.id} className={cn('flex items-center gap-2', i < courant ? 'text-emerald-300' : i === courant ? 'text-brand-cream' : 'text-brand-stone')}>
                        <span aria-hidden="true" className={cn('h-2 w-2 rounded-full bg-current', i === courant && 'animate-pulse')} />
                        {p.label}
                        {p.id === 'redaction' && i === courant && ecrit > 0 && (
                          <span className="text-brand-stone">· {Math.round(ecrit / 100) * 100} caractères écrits</span>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}
            </section>

            {/* Résultat */}
            <div ref={resultRef} className="scroll-mt-6">
              {missionActive && missionActive.status !== 'running' && (
                <MissionResult mission={missionActive} onValider={(id) => void valider(id)} validation={validation} />
              )}
            </div>

            {/* Historique */}
            {missions.length > 1 && (
              <section aria-labelledby="t-historique" className="flex flex-col gap-3">
                <h2 id="t-historique" className="font-display text-2xl font-bold leading-none">Missions précédentes</h2>
                <ul className="flex flex-col divide-y divide-white/10 rounded-xl border border-white/10">
                  {missions.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOuverte(m.id)
                          requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
                        }}
                        aria-current={m.id === ouverte}
                        className={cn(
                          'flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2.5 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-brand-amber',
                          m.id === ouverte && 'bg-white/5'
                        )}
                      >
                        <span className="text-xs text-brand-stone">{new Date(m.created_at).toLocaleDateString('fr-FR')}</span>
                        <span className="min-w-0 flex-1 truncate text-sm text-brand-sand">{m.request}</span>
                        <span className="text-xs font-semibold text-brand-sand">{MISSION_STATUS_LABEL[m.status]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Fiche de l'agent */}
          <aside aria-label={`Fiche de ${agent.nom}`} className="flex h-fit flex-col gap-5 rounded-2xl border border-white/10 bg-brand-mid p-5 text-sm">
            <Fiche titre="Ce qu'il lui faut" items={agent.entrees} />
            <Fiche titre="Ce qu'il remet" items={agent.sorties} />
            <Fiche titre="Ses règles" items={agent.regles} />
            {amont.length > 0 && <Liens titre="Il reçoit de" agents={amont} />}
            {aval.length > 0 && <Liens titre="Il transmet à" agents={aval} />}
            <p className="border-t border-white/10 pt-4 text-xs leading-relaxed text-brand-stone">
              L&apos;agent propose. La décision reste la vôtre : rien n&apos;est validé sans vous.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}

function Etape({ n, id, titre, aide }: { n: number; id: string; titre: string; aide: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <span aria-hidden="true" className="flex h-7 w-7 shrink-0 translate-y-0.5 items-center justify-center rounded-full bg-brand-amber font-display text-base font-bold text-brand-dark">
        {n}
      </span>
      <div>
        <h2 id={id} className="font-display text-2xl font-bold leading-none">{titre}</h2>
        <p className="mt-1 text-sm text-brand-stone">{aide}</p>
      </div>
    </div>
  )
}

function Fiche({ titre, items }: { titre: string; items: string[] }) {
  return (
    <section>
      <h3 className="font-bold text-brand-cream">{titre}</h3>
      <ul className="mt-1.5 flex flex-col gap-1 leading-relaxed text-brand-sand">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand-stone" />
            {t}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Liens({ titre, agents }: { titre: string; agents: AgentLien[] }) {
  return (
    <section>
      <h3 className="font-bold text-brand-cream">{titre}</h3>
      <ul className="mt-1.5 flex flex-col gap-1">
        {agents.map((a) => (
          <li key={a.id}>
            <Link href={`/dashboard/equipe/${a.id}`} className="text-brand-sand underline decoration-white/20 underline-offset-4 transition-colors hover:text-brand-cream focus-visible:outline-2 focus-visible:outline-brand-amber">
              {a.id} {a.nom}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
