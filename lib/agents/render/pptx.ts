// lib/agents/render/pptx.ts
// Résumé pour décider : une présentation courte, une idée par diapositive.
import PptxGenJS from 'pptxgenjs'
import type { MissionResult } from '../types'
import { MARQUE, dateFr, mentionVisa, type FichierMission, type MissionMeta } from './common'

const POLICE = 'Calibri'
const L = 13.33 // largeur, en pouces
const H = 7.5
const MX = 0.7 // marge latérale
const HAUT = 1.75 // début de la zone de contenu
const BAS = 6.6 // fin de la zone de contenu

type Slide = PptxGenJS.Slide

const morceaux = <T,>(items: T[], n: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += n) out.push(items.slice(i, i + n))
  return out
}

// Taille de police qui baisse quand le texte s'allonge, pour qu'il tienne dans sa case.
const taille = (texte: string, grande: number, petite: number, seuil: number) =>
  texte.length <= seuil ? grande : texte.length <= seuil * 2 ? Math.round((grande + petite) / 2) : petite

export async function renderPptx(result: MissionResult, m: MissionMeta, fichiers: FichierMission[]): Promise<Buffer> {
  const s = result.synthese
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE'
  pptx.author = 'ABEMA PM'
  pptx.title = s.titre

  const pied = [m.projetNom, dateFr(m.date), mentionVisa(m)].filter(Boolean).join('  ·  ')

  const page = (titre: string, suite = false): Slide => {
    const sl = pptx.addSlide()
    sl.background = { color: MARQUE.blanc }
    sl.addText(`ABEMA PM  ·  ${m.agentId} ${m.agentNom}`.toUpperCase(), {
      x: MX, y: 0.4, w: L - 2 * MX, h: 0.3, fontFace: POLICE, fontSize: 11, bold: true, color: MARQUE.ambreFonce, charSpacing: 2, margin: 0,
    })
    sl.addText(suite ? `${titre} (suite)` : titre, {
      x: MX, y: 0.72, w: L - 2 * MX, h: 0.7, fontFace: POLICE, fontSize: 30, bold: true, color: MARQUE.encre, margin: 0, valign: 'middle',
    })
    sl.addShape(pptx.ShapeType.rect, { x: MX, y: 1.47, w: 1.1, h: 0.06, fill: { color: MARQUE.ambre }, line: { color: MARQUE.ambre, width: 0 } })
    sl.addText(pied, { x: MX, y: 6.95, w: L - 2 * MX - 1, h: 0.3, fontFace: POLICE, fontSize: 10, color: MARQUE.grisClair, margin: 0 })
    sl.slideNumber = { x: L - MX - 0.6, y: 6.95, w: 0.6, h: 0.3, fontFace: POLICE, fontSize: 10, color: MARQUE.grisClair, align: 'right' }
    return sl
  }

  // 1. Titre
  {
    const sl = pptx.addSlide()
    sl.background = { color: MARQUE.nuit }
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.28, h: H, fill: { color: MARQUE.ambre }, line: { color: MARQUE.ambre, width: 0 } })
    sl.addText('RÉSUMÉ POUR DÉCIDER', {
      x: 1, y: 1.5, w: L - 2, h: 0.4, fontFace: POLICE, fontSize: 14, bold: true, color: MARQUE.ambre, charSpacing: 4, margin: 0,
    })
    sl.addText(s.titre, {
      x: 1, y: 2.0, w: L - 2, h: 2.2, fontFace: POLICE, fontSize: taille(s.titre, 44, 30, 45), bold: true, color: MARQUE.blanc, margin: 0, valign: 'top',
    })
    sl.addText(
      [
        { text: `${m.agentId} ${m.agentNom}`, options: { bold: true, color: MARQUE.blanc, breakLine: true } },
        { text: `Pôle ${m.poleNom}, sous la responsabilité de ${m.chef}`, options: { color: MARQUE.grisClair, breakLine: true } },
        { text: [m.projetNom ? `Projet : ${m.projetNom}` : null, dateFr(m.date)].filter(Boolean).join('  ·  '), options: { color: MARQUE.grisClair } },
      ],
      { x: 1, y: 4.6, w: L - 2, h: 1.2, fontFace: POLICE, fontSize: 16, margin: 0, valign: 'top', paraSpaceAfter: 4 }
    )
    sl.addText(mentionVisa(m), { x: 1, y: 6.6, w: L - 2, h: 0.35, fontFace: POLICE, fontSize: 12, italic: true, color: MARQUE.ambre, margin: 0 })
  }

  // 2. L'essentiel : le message clé, puis les chiffres clés
  {
    const sl = page("L'essentiel")
    const chiffres = s.chiffres.slice(0, 4)
    const hMsg = chiffres.length ? 2.3 : 3.6
    sl.addShape(pptx.ShapeType.rect, { x: MX, y: HAUT, w: L - 2 * MX, h: hMsg, fill: { color: MARQUE.creme }, line: { color: MARQUE.creme, width: 0 } })
    sl.addShape(pptx.ShapeType.rect, { x: MX, y: HAUT, w: 0.1, h: hMsg, fill: { color: MARQUE.ambre }, line: { color: MARQUE.ambre, width: 0 } })
    sl.addText(s.message_cle, {
      x: MX + 0.45, y: HAUT, w: L - 2 * MX - 0.8, h: hMsg, fontFace: POLICE, fontSize: taille(s.message_cle, 28, 20, 110), bold: true, color: MARQUE.encre, margin: 0, valign: 'middle',
    })
    if (chiffres.length) {
      const ecart = 0.3
      const w = (L - 2 * MX - ecart * (chiffres.length - 1)) / chiffres.length
      const y = HAUT + hMsg + 0.45
      chiffres.forEach((c, i) => {
        const x = MX + i * (w + ecart)
        sl.addShape(pptx.ShapeType.rect, { x, y, w, h: 1.95, fill: { color: MARQUE.blanc }, line: { color: MARQUE.trait, width: 1 } })
        sl.addText(c.valeur, {
          x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 1.0, fontFace: POLICE, fontSize: taille(c.valeur, 34, 20, 10), bold: true, color: MARQUE.ambreFonce, margin: 0, valign: 'middle',
        })
        sl.addText(c.libelle, {
          x: x + 0.2, y: y + 1.15, w: w - 0.4, h: 0.7, fontFace: POLICE, fontSize: 14, color: MARQUE.gris, margin: 0, valign: 'top',
        })
      })
    }
  }

  // Liste numérotée : une ligne par idée
  const liste = (titre: string, items: string[], couleur: string, prefixe?: string) => {
    morceaux(items, 5).forEach((groupe, g) => {
      const sl = page(titre, g > 0)
      const h = Math.min((BAS - HAUT) / groupe.length, 1.25)
      groupe.forEach((texte, i) => {
        const y = HAUT + i * h
        const numero = g * 5 + i + 1
        sl.addShape(pptx.ShapeType.ellipse, { x: MX, y, w: 0.55, h: 0.55, fill: { color: couleur }, line: { color: couleur, width: 0 } })
        sl.addText(String(numero), {
          x: MX, y, w: 0.55, h: 0.55, fontFace: POLICE, fontSize: 16, bold: true, color: MARQUE.blanc, align: 'center', valign: 'middle', margin: 0,
        })
        sl.addText(prefixe ? [{ text: `${prefixe} ${numero}. `, options: { bold: true } }, { text: texte }] : texte, {
          x: MX + 0.85, y: y + 0.07, w: L - 2 * MX - 0.85, h: h - 0.19, fontFace: POLICE, fontSize: taille(texte, 20, 15, 120), color: MARQUE.encre, margin: 0, valign: 'top',
        })
      })
    })
  }

  if (s.constats.length) liste("Ce qu'il faut retenir", s.constats, MARQUE.nuit)
  if (s.alertes.length) liste('Points de vigilance', s.alertes, MARQUE.rouge)
  if (s.decisions.length) liste('Vos décisions', s.decisions, MARQUE.ambreFonce, 'Décision')

  // Prochaines étapes : qui fait quoi, pour quand
  morceaux(s.prochaines_etapes, 6).forEach((groupe, g) => {
    const sl = page('Prochaines étapes', g > 0)
    const entete = (t: string) => ({ text: t, options: { bold: true, color: MARQUE.blanc, fill: { color: MARQUE.nuit } } })
    const lignes = groupe.map((a, i) =>
      [a.action, a.responsable, a.echeance].map((t) => ({
        text: t,
        options: { color: MARQUE.encre, fill: { color: i % 2 ? MARQUE.creme : MARQUE.blanc } },
      }))
    )
    sl.addTable([[entete('Action'), entete('Responsable'), entete('Échéance')], ...lignes], {
      x: MX, y: HAUT, w: L - 2 * MX, colW: [7.13, 2.7, 2.1], fontFace: POLICE, fontSize: 15, valign: 'middle',
      border: { type: 'solid', pt: 0.75, color: MARQUE.trait }, margin: [0.08, 0.15, 0.08, 0.15], autoPage: false,
    })
  })

  // Ce qui est remis, et ce qui a manqué
  {
    const docs = fichiers.filter((f) => f.cle !== 'synthese')
    const sl = page('Ce qui vous est remis')
    const h = Math.min((BAS - HAUT) / Math.max(docs.length, 1), 1.2)
    docs.forEach((f, i) => {
      const y = HAUT + i * h
      const fond = f.type === 'xlsx' ? '166534' : '1D4ED8'
      sl.addShape(pptx.ShapeType.rect, { x: MX, y: y + 0.1, w: 1.15, h: 0.5, fill: { color: fond }, line: { color: fond, width: 0 } })
      sl.addText(f.typeLabel, {
        x: MX, y: y + 0.1, w: 1.15, h: 0.5, fontFace: POLICE, fontSize: 13, bold: true, color: MARQUE.blanc, align: 'center', valign: 'middle', margin: 0,
      })
      sl.addText(
        [
          { text: f.titre, options: { bold: true, color: MARQUE.encre, fontSize: 18, breakLine: true } },
          { text: f.resume, options: { color: MARQUE.gris, fontSize: 14 } },
        ],
        { x: MX + 1.45, y, w: L - 2 * MX - 1.45, h: h - 0.1, fontFace: POLICE, margin: 0, valign: 'top' }
      )
    })
  }
  if (result.manques.length) liste('Ce qui a manqué pour aller plus loin', result.manques, MARQUE.gris)

  return (await pptx.write({ outputType: 'nodebuffer' })) as Buffer
}
