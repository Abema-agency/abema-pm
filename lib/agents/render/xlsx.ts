// lib/agents/render/xlsx.ts
// Met un livrable « tableur » en forme Excel.
import ExcelJS from 'exceljs'
import type { Livrable } from '../types'
import { MARQUE, dateFr, mentionVisa, type MissionMeta } from './common'

// Excel refuse ces caractères dans un nom de feuille, et limite à 31 caractères.
function nomFeuille(nom: string, pris: Set<string>): string {
  const base = (nom.replace(/[\\/?*[\]:]/g, ' ').trim() || 'Feuille').slice(0, 31)
  let n = base
  let i = 2
  while (pris.has(n.toLowerCase())) n = `${base.slice(0, 28)} ${i++}`
  pris.add(n.toLowerCase())
  return n
}

// Un nombre écrit simplement devient un vrai nombre. Le reste (montants avec unité, dates, codes) reste du texte.
function valeur(v: string): string | number {
  const t = v.trim()
  if (/^-?\d{1,15}([.,]\d+)?$/.test(t) && !/^0\d/.test(t)) return Number(t.replace(',', '.'))
  return v
}

export async function renderXlsx(l: Livrable, m: MissionMeta): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'ABEMA PM'
  wb.created = m.date
  const pris = new Set<string>()

  for (const f of l.feuilles) {
    const n = Math.max(f.colonnes.length, 1)
    const ws = wb.addWorksheet(nomFeuille(f.nom, pris), { views: [{ state: 'frozen', ySplit: 4 }] })

    ws.mergeCells(1, 1, 1, n)
    const titre = ws.getCell(1, 1)
    titre.value = l.titre
    titre.font = { name: 'Calibri', size: 14, bold: true, color: { argb: `FF${MARQUE.encre}` } }
    ws.getRow(1).height = 24

    ws.mergeCells(2, 1, 2, n)
    const sous = ws.getCell(2, 1)
    sous.value = [m.projetNom ? `Projet : ${m.projetNom}` : null, `Établi le ${dateFr(m.date)}`, `${m.agentId} ${m.agentNom}`, mentionVisa(m)]
      .filter(Boolean)
      .join('  ·  ')
    sous.font = { name: 'Calibri', size: 9, italic: true, color: { argb: `FF${MARQUE.gris}` } }

    const entete = ws.getRow(4)
    f.colonnes.forEach((c, i) => {
      const cell = entete.getCell(i + 1)
      cell.value = c
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: `FF${MARQUE.blanc}` } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${MARQUE.nuit}` } }
      cell.alignment = { vertical: 'middle', wrapText: true }
      cell.border = { bottom: { style: 'medium', color: { argb: `FF${MARQUE.ambre}` } } }
    })
    entete.height = 26

    f.lignes.forEach((ligne, r) => {
      const row = ws.getRow(5 + r)
      f.colonnes.forEach((_, i) => {
        const cell = row.getCell(i + 1)
        cell.value = valeur(ligne[i] ?? '')
        cell.font = { name: 'Calibri', size: 11 }
        cell.alignment = { vertical: 'top', wrapText: true }
        cell.border = { bottom: { style: 'thin', color: { argb: `FF${MARQUE.trait}` } } }
        if (r % 2) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${MARQUE.creme}` } }
      })
    })

    f.colonnes.forEach((c, i) => {
      const plusLong = Math.max(c.length, ...f.lignes.map((ligne) => (ligne[i] ?? '').length))
      ws.getColumn(i + 1).width = Math.min(Math.max(plusLong + 2, 12), 60)
    })

    if (f.colonnes.length) {
      ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: f.colonnes.length } }
    }
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 }
  }

  if (!l.feuilles.length) wb.addWorksheet('Feuille 1')

  return Buffer.from(await wb.xlsx.writeBuffer())
}
