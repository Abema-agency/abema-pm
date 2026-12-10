// lib/agents/render/docx.ts
// Met un livrable « document » en forme Word.
import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, Packer, PageNumber, Paragraph,
  ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx'
import type { Livrable, Tableau } from '../types'
import { MARQUE, dateFr, mentionVisa, type MissionMeta } from './common'

const POLICE = 'Calibri'
const LARGEUR = 9638 // A4, marges de 2 cm, en DXA

function tableau(t: Tableau): Table {
  const n = t.colonnes.length
  const largeurs = Array.from({ length: n }, () => Math.floor(LARGEUR / n))
  const bord = { style: BorderStyle.SINGLE, size: 4, color: MARQUE.trait }
  const bords = { top: bord, bottom: bord, left: bord, right: bord }
  const marges = { top: 70, bottom: 70, left: 100, right: 100 }

  const entete = new TableRow({
    tableHeader: true,
    children: t.colonnes.map(
      (c, i) =>
        new TableCell({
          width: { size: largeurs[i], type: WidthType.DXA },
          borders: bords,
          margins: marges,
          shading: { type: ShadingType.CLEAR, fill: MARQUE.nuit, color: 'auto' },
          children: [new Paragraph({ children: [new TextRun({ text: c, bold: true, color: MARQUE.blanc, size: 20, font: POLICE })] })],
        })
    ),
  })

  const lignes = t.lignes.map(
    (l, r) =>
      new TableRow({
        children: t.colonnes.map(
          (_, i) =>
            new TableCell({
              width: { size: largeurs[i], type: WidthType.DXA },
              borders: bords,
              margins: marges,
              shading: r % 2 ? { type: ShadingType.CLEAR, fill: MARQUE.creme, color: 'auto' } : undefined,
              children: [new Paragraph({ children: [new TextRun({ text: l[i] ?? '', size: 20, font: POLICE })] })],
            })
        ),
      })
  )

  return new Table({ width: { size: LARGEUR, type: WidthType.DXA }, columnWidths: largeurs, rows: [entete, ...lignes] })
}

export async function renderDocx(l: Livrable, m: MissionMeta): Promise<Buffer> {
  const corps: (Paragraph | Table)[] = [
    new Paragraph({
      spacing: { after: 80 },
      children: [new TextRun({ text: 'ABEMA PM', bold: true, color: MARQUE.ambreFonce, size: 18, font: POLICE, characterSpacing: 40 })],
    }),
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
      children: [new TextRun({ text: l.titre, bold: true, size: 44, color: MARQUE.encre, font: POLICE })],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: [m.projetNom ? `Projet : ${m.projetNom}` : null, `Établi le ${dateFr(m.date)}`, `${m.agentId} ${m.agentNom}, pôle ${m.poleNom}`]
            .filter(Boolean)
            .join('  ·  '),
          size: 18,
          color: MARQUE.gris,
          font: POLICE,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 280 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: MARQUE.ambre, space: 6 } },
      children: [new TextRun({ text: mentionVisa(m), size: 18, italics: true, color: MARQUE.gris, font: POLICE })],
    }),
  ]

  if (l.resume) {
    corps.push(
      new Paragraph({
        spacing: { after: 280 },
        shading: { type: ShadingType.CLEAR, fill: MARQUE.creme, color: 'auto' },
        children: [new TextRun({ text: l.resume, size: 22, font: POLICE })],
      })
    )
  }

  for (const s of l.sections) {
    if (s.titre) {
      corps.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 280, after: 120 },
          keepNext: true,
          children: [new TextRun({ text: s.titre, bold: true, size: 28, color: MARQUE.encre, font: POLICE })],
        })
      )
    }
    for (const p of s.paragraphes) {
      corps.push(new Paragraph({ spacing: { after: 120, line: 300 }, children: [new TextRun({ text: p, size: 22, font: POLICE })] }))
    }
    for (const p of s.puces) {
      corps.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 60, line: 290 }, children: [new TextRun({ text: p, size: 22, font: POLICE })] }))
    }
    if (s.tableau.colonnes.length) {
      corps.push(new Paragraph({ spacing: { after: 60 }, children: [] }))
      corps.push(tableau(s.tableau))
      corps.push(new Paragraph({ spacing: { after: 120 }, children: [] }))
    }
  }

  const doc = new Document({
    creator: 'ABEMA PM',
    title: l.titre,
    styles: { default: { document: { run: { font: POLICE, size: 22 } } } },
    sections: [
      {
        properties: {
          page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `ABEMA PM  ·  ${l.titre}  ·  page `, size: 16, color: MARQUE.grisClair, font: POLICE }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MARQUE.grisClair, font: POLICE }),
                ],
              }),
            ],
          }),
        },
        children: corps,
      },
    ],
  })

  return Packer.toBuffer(doc)
}
