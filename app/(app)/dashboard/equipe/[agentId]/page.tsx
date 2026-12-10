// app/(app)/dashboard/equipe/[agentId]/page.tsx
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { amontOf, avalOf, etapeOf, getAgent, poleOf } from '@/lib/agents/catalogue'
import { AgentWorkspace } from '@/components/equipe/AgentWorkspace'

interface Props {
  params: Promise<{ agentId: string }>
  searchParams: Promise<{ mission?: string }>
}

export default async function AgentPage({ params, searchParams }: Props) {
  const { agentId } = await params
  const { mission } = await searchParams
  const agent = getAgent(agentId)
  if (!agent) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [projets, documents, missions] = await Promise.all([
    supabase.from('projects').select('id, name, sector').order('created_at', { ascending: false }),
    supabase
      .from('agent_documents')
      .select('id, name, storage_path, size_bytes, created_at')
      .eq('agent_id', agent.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('agent_missions')
      .select('id, agent_id, project_id, request, status, document_names, result, error, created_at')
      .eq('agent_id', agent.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const lien = (a: { id: string; nom: string }) => ({ id: a.id, nom: a.nom })
  const liste = missions.data ?? []

  return (
    <AgentWorkspace
      key={agent.id}
      agent={agent}
      pole={poleOf(agent.id)}
      etapeNom={etapeOf(agent)?.nom ?? null}
      amont={amontOf(agent.id).map(lien)}
      aval={avalOf(agent.id).map(lien)}
      userId={user.id}
      projets={projets.data ?? []}
      documentsInitiaux={documents.data ?? []}
      missionsInitiales={liste}
      missionOuverte={mission && liste.some((m) => m.id === mission) ? mission : null}
      baseReady={!documents.error && !missions.error}
    />
  )
}
