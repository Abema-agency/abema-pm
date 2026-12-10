// lib/agents/render/common.ts
import type { Livrable, MissionResult } from '../types'
import { nomSur } from '../limits'

export type MissionMeta = {
  agentId: string
  agentNom: string
  poleNom: string
  chef: string
  projetNom: string | null
  date: Date
  valide: boolean
}

export const MARQUE = {
  nuit: '0A0A0F',
  ambre: 'F59E0B',
  ambreFonce: 'B45309',
  creme: 'F7F3EA',
  encre: '1C1917',
  gris: '57534E',
  grisClair: 'A8A29E',
  trait: 'E7E5E4',
  rouge: 'B91C1C',
  blanc: 'FFFFFF',
}

export const dateFr = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const dateNom = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

export type FichierMission = {
  cle: string // 'synthese' ou l'index du livrable
  titre: string
  type: 'pptx' | 'docx' | 'xlsx'
  typeLabel: 'PowerPoint' | 'Word' | 'Excel'
  resume: string
  nomFichier: string
}

const EXT: Record<Livrable['format'], { type: 'docx' | 'xlsx'; label: 'Word' | 'Excel' }> = {
  document: { type: 'docx', label: 'Word' },
  tableur: { type: 'xlsx', label: 'Excel' },
}

export function fichiersDe(result: MissionResult, agentId: string, date: Date): FichierMission[] {
  const base = (titre: string, ext: string) => `ABEMA_${agentId}_${nomSur(titre, 50)}_A_${dateNom(date)}.${ext}`
  return [
    {
      cle: 'synthese',
      titre: 'Résumé pour décider',
      type: 'pptx',
      typeLabel: 'PowerPoint',
      resume: result.synthese.message_cle,
      nomFichier: base(`Resume-${result.synthese.titre}`, 'pptx'),
    },
    ...result.livrables.map((l, i) => ({
      cle: String(i),
      titre: l.titre,
      type: EXT[l.format].type,
      typeLabel: EXT[l.format].label,
      resume: l.resume,
      nomFichier: base(l.titre, EXT[l.format].type),
    })),
  ]
}

export const MIME: Record<FichierMission['type'], string> = {
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

export const mentionVisa = (m: MissionMeta) =>
  m.valide ? 'Validé par le dirigeant' : 'Projet à valider par le dirigeant'
