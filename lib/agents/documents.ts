// lib/agents/documents.ts
// Transforme les documents déposés en contenu lisible par l'agent. Côté serveur uniquement.
import type Anthropic from '@anthropic-ai/sdk'
import mammoth from 'mammoth'
import ExcelJS from 'exceljs'
import { MAX_BINARY_BYTES, MAX_TEXT_CHARS, extOf, tailleLisible } from './limits'

export type FichierDepose = { name: string; bytes: Buffer }

export class DocumentError extends Error {}

const IMAGE_MIME: Record<string, 'image/png' | 'image/jpeg' | 'image/webp'> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

function cellule(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toLocaleDateString('fr-FR')
  if (typeof v === 'object') {
    const o = v as unknown as Record<string, unknown>
    if ('result' in o) return cellule(o.result as ExcelJS.CellValue)
    if ('text' in o) return String(o.text ?? '')
    if (Array.isArray(o.richText)) return (o.richText as { text: string }[]).map((r) => r.text).join('')
    if ('error' in o) return String(o.error)
    return ''
  }
  return String(v)
}

async function texteExcel(bytes: Buffer): Promise<string> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(bytes as unknown as ArrayBuffer)
  const parts: string[] = []
  wb.eachSheet((ws) => {
    const lignes: string[] = []
    ws.eachRow({ includeEmpty: false }, (row) => {
      const vals: string[] = []
      row.eachCell({ includeEmpty: true }, (cell) => vals.push(cellule(cell.value).replace(/\s+/g, ' ').trim()))
      lignes.push(vals.join(' | '))
    })
    parts.push(`### Feuille « ${ws.name} »\n${lignes.join('\n')}`)
  })
  return parts.join('\n\n')
}

async function texteDe(f: FichierDepose, ext: string): Promise<string> {
  if (ext === 'docx') return (await mammoth.extractRawText({ buffer: f.bytes })).value
  if (ext === 'xlsx') return texteExcel(f.bytes)
  return f.bytes.toString('utf8')
}

// Renvoie les blocs de contenu à placer avant la demande dans le message envoyé à l'agent.
export async function toContentBlocks(fichiers: FichierDepose[]): Promise<Anthropic.ContentBlockParam[]> {
  const blocks: Anthropic.ContentBlockParam[] = []
  let binaire = 0
  let texte = 0

  for (const f of fichiers) {
    const ext = extOf(f.name)

    if (ext === 'pdf') {
      binaire += f.bytes.length
      blocks.push({
        type: 'document',
        title: f.name,
        source: { type: 'base64', media_type: 'application/pdf', data: f.bytes.toString('base64') },
      })
    } else if (ext in IMAGE_MIME) {
      binaire += f.bytes.length
      blocks.push({ type: 'text', text: `Image déposée : ${f.name}` })
      blocks.push({
        type: 'image',
        source: { type: 'base64', media_type: IMAGE_MIME[ext], data: f.bytes.toString('base64') },
      })
    } else if (['docx', 'xlsx', 'csv', 'txt', 'md'].includes(ext)) {
      let contenu: string
      try {
        contenu = (await texteDe(f, ext)).trim()
      } catch {
        throw new DocumentError(`Impossible de lire « ${f.name} ». Le fichier est peut-être abîmé ou protégé.`)
      }
      if (!contenu) throw new DocumentError(`« ${f.name} » ne contient pas de texte lisible.`)
      texte += contenu.length
      blocks.push({
        type: 'document',
        title: f.name,
        source: { type: 'text', media_type: 'text/plain', data: contenu },
      })
    } else {
      throw new DocumentError(`Format non pris en charge : « ${f.name} ».`)
    }
  }

  if (binaire > MAX_BINARY_BYTES) {
    throw new DocumentError(
      `Les PDF et images de cette mission pèsent ${tailleLisible(binaire)}. Le maximum est ${tailleLisible(MAX_BINARY_BYTES)} par mission. Décochez un document ou découpez-le.`
    )
  }
  if (texte > MAX_TEXT_CHARS) {
    throw new DocumentError(
      `Les documents texte de cette mission sont trop longs (${Math.round(texte / 1000)} 000 caractères, maximum ${MAX_TEXT_CHARS / 1000} 000). Décochez un document ou découpez-le.`
    )
  }
  return blocks
}
