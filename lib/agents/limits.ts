// lib/agents/limits.ts
// Limites du dépôt de documents. Fichier sans dépendance serveur : utilisable côté navigateur.

export const BUCKET = 'agent-documents'
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_FILES_PER_MISSION = 8
export const MAX_BINARY_BYTES = 20 * 1024 * 1024 // PDF + images envoyés tels quels, par mission
export const MAX_TEXT_CHARS = 600_000 // texte extrait (Word, Excel, CSV, TXT), par mission
export const MAX_DEMANDE_CHARS = 4000

export const ACCEPTED_EXT = ['pdf', 'docx', 'xlsx', 'csv', 'txt', 'md', 'png', 'jpg', 'jpeg', 'webp'] as const
export const ACCEPT_ATTR = ACCEPTED_EXT.map((e) => `.${e}`).join(',')
export const ACCEPTED_LABEL = 'PDF, Word (.docx), Excel (.xlsx), CSV, texte, image'

export function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i < 0 ? '' : name.slice(i + 1).toLowerCase()
}

export function isAccepted(name: string): boolean {
  return (ACCEPTED_EXT as readonly string[]).includes(extOf(name))
}

export function tailleLisible(octets: number): string {
  if (octets < 1024) return `${octets} o`
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`
  return `${(octets / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`
}

// Nom de fichier sûr pour le stockage et les téléchargements.
export function nomSur(name: string, max = 80): string {
  const propre = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return (propre || 'fichier').slice(0, max)
}
