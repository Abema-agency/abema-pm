// lib/agents/types.ts
// Forme du résultat d'une mission : ce que l'agent rend, avant mise en forme en fichiers.

export type SyntheseChiffre = { libelle: string; valeur: string }
export type SyntheseAction = { action: string; responsable: string; echeance: string }

export type Synthese = {
  titre: string
  message_cle: string
  constats: string[]
  chiffres: SyntheseChiffre[]
  alertes: string[]
  decisions: string[]
  prochaines_etapes: SyntheseAction[]
}

export type Tableau = { colonnes: string[]; lignes: string[][] }

export type Section = {
  titre: string
  paragraphes: string[]
  puces: string[]
  tableau: Tableau
}

export type Feuille = { nom: string; colonnes: string[]; lignes: string[][] }

export type LivrableFormat = 'document' | 'tableur'

export type Livrable = {
  titre: string
  format: LivrableFormat
  resume: string
  sections: Section[]
  feuilles: Feuille[]
}

export type MissionResult = {
  synthese: Synthese
  livrables: Livrable[]
  manques: string[]
}

export type MissionStatus = 'running' | 'to_validate' | 'validated' | 'failed'

export const MISSION_STATUS_LABEL: Record<MissionStatus, string> = {
  running: 'En cours',
  to_validate: 'À valider',
  validated: 'Validé',
  failed: 'Échec',
}

// Schéma JSON envoyé à Claude (sorties structurées) : tous les champs sont requis,
// les listes peuvent être vides.
const str = { type: 'string' } as const
const strList = { type: 'array', items: str } as const
const grille = { type: 'array', items: strList } as const

export const MISSION_RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['synthese', 'livrables', 'manques'],
  properties: {
    synthese: {
      type: 'object',
      additionalProperties: false,
      required: ['titre', 'message_cle', 'constats', 'chiffres', 'alertes', 'decisions', 'prochaines_etapes'],
      properties: {
        titre: str,
        message_cle: str,
        constats: strList,
        chiffres: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['libelle', 'valeur'],
            properties: { libelle: str, valeur: str },
          },
        },
        alertes: strList,
        decisions: strList,
        prochaines_etapes: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['action', 'responsable', 'echeance'],
            properties: { action: str, responsable: str, echeance: str },
          },
        },
      },
    },
    livrables: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['titre', 'format', 'resume', 'sections', 'feuilles'],
        properties: {
          titre: str,
          format: { type: 'string', enum: ['document', 'tableur'] },
          resume: str,
          sections: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['titre', 'paragraphes', 'puces', 'tableau'],
              properties: {
                titre: str,
                paragraphes: strList,
                puces: strList,
                tableau: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['colonnes', 'lignes'],
                  properties: { colonnes: strList, lignes: grille },
                },
              },
            },
          },
          feuilles: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['nom', 'colonnes', 'lignes'],
              properties: { nom: str, colonnes: strList, lignes: grille },
            },
          },
        },
      },
    },
    manques: strList,
  },
} as const

// Contrôle de forme du JSON reçu. Renvoie le résultat nettoyé ou lève une erreur.
export function parseMissionResult(raw: unknown): MissionResult {
  const o = raw as Partial<MissionResult> | null
  if (!o || typeof o !== 'object') throw new Error('Résultat illisible')
  const s = o.synthese
  if (!s || typeof s.titre !== 'string' || typeof s.message_cle !== 'string') {
    throw new Error('Synthèse absente du résultat')
  }
  const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
  const grid = (v: unknown): string[][] => (Array.isArray(v) ? v.map((r) => list(r)) : [])
  const livrables: Livrable[] = (Array.isArray(o.livrables) ? o.livrables : []).map((l) => ({
    titre: String(l?.titre ?? 'Livrable'),
    format: l?.format === 'tableur' ? 'tableur' : 'document',
    resume: String(l?.resume ?? ''),
    sections: (Array.isArray(l?.sections) ? l.sections : []).map((sec) => ({
      titre: String(sec?.titre ?? ''),
      paragraphes: list(sec?.paragraphes),
      puces: list(sec?.puces),
      tableau: { colonnes: list(sec?.tableau?.colonnes), lignes: grid(sec?.tableau?.lignes) },
    })),
    feuilles: (Array.isArray(l?.feuilles) ? l.feuilles : []).map((f) => ({
      nom: String(f?.nom ?? 'Feuille'),
      colonnes: list(f?.colonnes),
      lignes: grid(f?.lignes),
    })),
  }))
  if (!livrables.length) throw new Error('Aucun livrable dans le résultat')
  return {
    synthese: {
      titre: s.titre,
      message_cle: s.message_cle,
      constats: list(s.constats),
      chiffres: (Array.isArray(s.chiffres) ? s.chiffres : []).map((c) => ({
        libelle: String(c?.libelle ?? ''),
        valeur: String(c?.valeur ?? ''),
      })),
      alertes: list(s.alertes),
      decisions: list(s.decisions),
      prochaines_etapes: (Array.isArray(s.prochaines_etapes) ? s.prochaines_etapes : []).map((a) => ({
        action: String(a?.action ?? ''),
        responsable: String(a?.responsable ?? ''),
        echeance: String(a?.echeance ?? ''),
      })),
    },
    livrables,
    manques: list(o.manques),
  }
}
