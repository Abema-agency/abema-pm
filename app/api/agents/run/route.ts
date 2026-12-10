// app/api/agents/run/route.ts
// Lance une mission : lit les documents déposés, fait travailler l'agent, enregistre le résultat.
// La réponse est un flux de lignes JSON : { type: 'etape' | 'redaction' | 'fin' | 'erreur', … }
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { PLAN_LIMITS } from '@/types/copilote'
import type { Plan } from '@/types/copilote'
import type { Json } from '@/types/supabase'
import { getAgent, poleOf } from '@/lib/agents/catalogue'
import { BUCKET, MAX_DEMANDE_CHARS, MAX_FILES_PER_MISSION } from '@/lib/agents/limits'
import { DocumentError, type FichierDepose } from '@/lib/agents/documents'
import { MissionError, runMission } from '@/lib/agents/run'
import type { ProjetContexte } from '@/lib/agents/prompt'

export const runtime = 'nodejs'
export const maxDuration = 300

const SECTEURS: Record<string, string> = {
  construction: 'Bâtiment et travaux',
  it_software: 'Informatique',
  marketing_events: 'Marketing et événementiel',
  rd_innovation: 'Recherche et innovation',
  transformation: "Transformation d'entreprise",
  product_launch: 'Lancement de produit',
  regulatory_public: 'Secteur public et réglementaire',
  other: 'Autre',
}

function getPlan(raw: string | undefined | null): Plan {
  const v = (raw ?? '').toLowerCase()
  return v === 'solo' || v === 'pro' || v === 'team' ? v : 'lite'
}

type Body = {
  agentId?: string
  projectId?: string | null
  demande?: string
  documentIds?: string[]
  chantier?: boolean
}

const refus = (error: string, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error, ...extra }, { status })

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return refus('Connexion requise', 401)

  let body: Body
  try {
    body = await request.json()
  } catch {
    return refus('Demande illisible', 400)
  }

  const agent = body.agentId ? getAgent(body.agentId) : undefined
  if (!agent) return refus('Agent inconnu', 400)
  const pole = poleOf(agent.id)

  const demande = (body.demande ?? '').trim()
  if (demande.length < 10) return refus('Décrivez ce que vous attendez en une phrase au moins.', 400)
  if (demande.length > MAX_DEMANDE_CHARS) return refus(`La demande dépasse ${MAX_DEMANDE_CHARS} caractères.`, 400)

  const documentIds = Array.isArray(body.documentIds) ? body.documentIds.filter((x) => typeof x === 'string') : []
  if (documentIds.length > MAX_FILES_PER_MISSION) {
    return refus(`Une mission prend ${MAX_FILES_PER_MISSION} documents au maximum.`, 400)
  }

  // Limite journalière du plan, partagée avec le Copilote
  const { data: profile } = await supabase.from('profiles').select('org_id').eq('id', user.id).single()
  let orgPlan: string | null = null
  if (profile?.org_id) {
    const { data: org } = await supabase.from('organizations').select('plan').eq('id', profile.org_id).single()
    orgPlan = org?.plan ?? null
  }
  const plan = getPlan(orgPlan)
  const limite = PLAN_LIMITS[plan].dailyRequests
  if (limite !== -1) {
    const debut = new Date()
    debut.setHours(0, 0, 0, 0)
    const { count } = await supabase
      .from('ai_interactions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', debut.toISOString())
    if ((count ?? 0) >= limite) {
      return refus(`Limite du jour atteinte (${limite} demandes sur le plan ${plan}).`, 429, { limitReached: true, plan })
    }
  }

  // Projet (facultatif)
  let projet: ProjetContexte | null = null
  const projectId = body.projectId || null
  if (projectId) {
    const { data: p } = await supabase
      .from('projects')
      .select('name, sector, approach, description')
      .eq('id', projectId)
      .single()
    if (!p) return refus('Projet introuvable', 404)
    projet = {
      nom: p.name,
      secteur: SECTEURS[p.sector ?? 'other'] ?? 'non précisé',
      approche: p.approach,
      description: p.description,
      chantier: p.sector === 'construction' || body.chantier === true,
    }
  } else if (body.chantier) {
    projet = { nom: 'non précisé', secteur: 'Bâtiment et travaux', chantier: true }
  }

  // Documents déposés chez cet agent (la sécurité par ligne limite aux documents de l'utilisateur)
  let documents: { id: string; name: string; storage_path: string }[] = []
  if (documentIds.length) {
    const { data, error } = await supabase
      .from('agent_documents')
      .select('id, name, storage_path')
      .eq('agent_id', agent.id)
      .in('id', documentIds)
    if (error) return refus("Le dépôt de documents n'est pas disponible. La base doit être mise à jour.", 503)
    documents = data ?? []
    if (documents.length !== documentIds.length) return refus('Un document sélectionné est introuvable.', 404)
  }

  const { data: mission, error: creation } = await supabase
    .from('agent_missions')
    .insert({
      user_id: user.id,
      project_id: projectId,
      agent_id: agent.id,
      request: demande,
      status: 'running',
      document_names: documents.map((d) => d.name),
    })
    .select('id')
    .single()
  if (creation || !mission) {
    return refus("Les missions ne sont pas disponibles. La base doit être mise à jour.", 503)
  }

  const encoder = new TextEncoder()
  const flux = new ReadableStream({
    async start(controller) {
      const dire = (o: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(o) + '\n'))
      try {
        dire({ type: 'etape', etape: 'lecture', missionId: mission.id })
        const fichiers: FichierDepose[] = []
        for (const d of documents) {
          const { data: blob, error } = await supabase.storage.from(BUCKET).download(d.storage_path)
          if (error || !blob) throw new DocumentError(`Impossible de récupérer « ${d.name} ».`)
          fichiers.push({ name: d.name, bytes: Buffer.from(await blob.arrayBuffer()) })
        }

        dire({ type: 'etape', etape: 'redaction' })
        let dernier = 0
        const run = await runMission({
          agent,
          pole,
          projet,
          demande,
          fichiers,
          onRedaction: (n) => {
            if (n - dernier >= 400) {
              dernier = n
              dire({ type: 'redaction', caracteres: n })
            }
          },
        })

        dire({ type: 'etape', etape: 'mise_en_forme' })
        await supabase
          .from('agent_missions')
          .update({
            status: 'to_validate',
            result: run.result as unknown as Json,
            model: run.model,
            input_tokens: run.inputTokens,
            output_tokens: run.outputTokens,
          })
          .eq('id', mission.id)
        await supabase.from('ai_interactions').insert({
          project_id: projectId,
          user_id: user.id,
          interaction_type: `mission:${agent.id}`,
          prompt_preview: demande.slice(0, 100),
          tokens_used: run.outputTokens,
        })
        dire({ type: 'fin', missionId: mission.id })
      } catch (err) {
        const connu = err instanceof MissionError || err instanceof DocumentError
        const message = connu ? (err as Error).message : "La mission s'est arrêtée sur une erreur. Relancez-la."
        if (!connu) console.error('[agents/run]', err)
        await supabase.from('agent_missions').update({ status: 'failed', error: message }).eq('id', mission.id)
        dire({ type: 'erreur', message, missionId: mission.id })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(flux, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}
