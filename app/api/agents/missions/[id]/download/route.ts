// app/api/agents/missions/[id]/download/route.ts
// Met en forme un livrable d'une mission et le renvoie : ?fichier=synthese (PowerPoint) ou 0, 1, 2… (Word ou Excel).
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAgent, poleOf } from '@/lib/agents/catalogue'
import { parseMissionResult } from '@/lib/agents/types'
import { MIME, fichiersDe, type MissionMeta } from '@/lib/agents/render/common'
import { renderDocx } from '@/lib/agents/render/docx'
import { renderXlsx } from '@/lib/agents/render/xlsx'
import { renderPptx } from '@/lib/agents/render/pptx'

export const runtime = 'nodejs'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Connexion requise' }, { status: 401 })

  const { data: mission } = await supabase
    .from('agent_missions')
    .select('agent_id, project_id, status, result, created_at')
    .eq('id', id)
    .single()
  if (!mission || !mission.result) return NextResponse.json({ error: 'Mission introuvable' }, { status: 404 })

  const agent = getAgent(mission.agent_id)
  if (!agent) return NextResponse.json({ error: 'Agent inconnu' }, { status: 404 })
  const pole = poleOf(agent.id)

  let result
  try {
    result = parseMissionResult(mission.result)
  } catch {
    return NextResponse.json({ error: 'Résultat illisible' }, { status: 422 })
  }

  let projetNom: string | null = null
  if (mission.project_id) {
    const { data: p } = await supabase.from('projects').select('name').eq('id', mission.project_id).single()
    projetNom = p?.name ?? null
  }

  const date = new Date(mission.created_at)
  const meta: MissionMeta = {
    agentId: agent.id,
    agentNom: agent.nom,
    poleNom: pole.nom,
    chef: pole.chef,
    projetNom,
    date,
    valide: mission.status === 'validated',
  }

  const fichiers = fichiersDe(result, agent.id, date)
  const cle = request.nextUrl.searchParams.get('fichier') ?? 'synthese'
  const fichier = fichiers.find((f) => f.cle === cle)
  if (!fichier) return NextResponse.json({ error: 'Fichier introuvable' }, { status: 404 })

  let contenu: Buffer
  if (fichier.type === 'pptx') contenu = await renderPptx(result, meta, fichiers)
  else if (fichier.type === 'xlsx') contenu = await renderXlsx(result.livrables[Number(cle)], meta)
  else contenu = await renderDocx(result.livrables[Number(cle)], meta)

  return new Response(new Uint8Array(contenu), {
    headers: {
      'Content-Type': MIME[fichier.type],
      'Content-Disposition': `attachment; filename="${fichier.nomFichier}"`,
      'Content-Length': String(contenu.length),
      'Cache-Control': 'no-store',
    },
  })
}
