// app/(app)/dashboard/equipe/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { EquipeClient } from '@/components/equipe/EquipeClient'

export const metadata = { title: "Équipe d'agents · Abema PM" }

export default async function EquipePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: missions, error } = await supabase
    .from('agent_missions')
    .select('id, agent_id, status, request, created_at')
    .order('created_at', { ascending: false })
    .limit(6)

  return <EquipeClient missions={missions ?? []} baseReady={!error} />
}
