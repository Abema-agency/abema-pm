// Construit la maquette HTML autonome à partir du catalogue des agents Abema PM.
// Usage : node build.mjs <catalogue.json> <template.html> <sortie.html>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const [, , catPath, tplPath, outPath] = process.argv
const cat = JSON.parse(readFileSync(catPath, 'utf8'))

const statut = (s) => (s.startsWith('Actif') ? 'A' : s.startsWith('En déploiement') ? 'D' : 'N')

// Livrables repris des tables « Livrables attendus » de l'orchestrateur,
// pour les agents dont la fiche catalogue n'a pas de sorties.
const LIVRABLES = {
  'AG-01': ['Approche de conduite prédictive, adaptative ou hybride'],
  'AG-03': ['Charte du projet'],
  'AG-04': ['Structure de découpage'],
  'AG-05': ['Plan de communication'],
  'AG-06': ['Leçons apprises'],
  'AG-08': ['Registre des risques'],
  'AG-09': ['Alertes sur les risques'],
  'AG-11': ['Réponses aux risques'],
  'AG-12': ['Simulation des délais'],
  'AG-13': ['Prévision de la date de fin'],
  'AG-14': ['Coût final prévu'],
  'AG-15': ['Valeur acquise'],
  'AG-16': ['Statut hebdomadaire'],
  'AG-17': ['Synthèse de direction'],
  'AG-19': ['Écarts de délai et de coût'],
  'AG-20': ['Suivi des jalons'],
  'AG-21': ['Compte rendu'],
  'AG-22': ['Ordre du jour'],
  'AG-23': ['Registre des parties prenantes'],
  'AG-24': ["Plan d'engagement"],
  'AG-25': ['Qui décide quoi'],
}

const agents = cat.agents.map((a) => ({
  id: a.id,
  nom: a.nom,
  famille: a.famille,
  etape: a.etape,
  statut: statut(a.statut),
  skill: a.skill || null,
  mission: a.mission,
  entrees: a.entrees || [],
  etapes: a.etapes || [],
  sorties: a.sorties && a.sorties.length ? a.sorties : LIVRABLES[a.id] || [],
  regles: a.regles || [],
  declencheurs: a.declencheurs || [],
  pmbok: a.pmbok || [],
  horsPm: a.hors_pm || null,
}))

const ids = (...n) => n.map((x) => 'AG-' + String(x).padStart(2, '0'))

const poles = [
  { id: 'direction', nom: 'Direction', chef: 'Salma', genre: 'f', role: 'Directrice de projet', couleur: '#F59E0B',
    pitch: "Elle situe votre projet, choisit le bon agent et vérifie que le travail passe bien de l'un à l'autre.",
    agents: ids(2, 1, 3, 4) },
  { id: 'offres', nom: 'Avant-vente', chef: 'Hugo', genre: 'm', role: 'Responsable des offres', couleur: '#60A5FA',
    pitch: "Il lit l'appel d'offres, vous aide à décider d'y aller ou non, chiffre et monte le dossier.",
    agents: ids(31, 32, 33, 34, 35, 36, 37) },
  { id: 'planning', nom: 'Planning', chef: 'Yanis', genre: 'm', role: 'Responsable du planning', couleur: '#34D399',
    pitch: 'Il construit le planning, le contrôle et suit les dates clés chaque semaine.',
    agents: ids(39, 40, 51, 52, 13, 20, 41, 42) },
  { id: 'budget', nom: 'Budget et achats', chef: 'Clara', genre: 'f', role: 'Responsable budget et achats', couleur: '#FBBF24',
    pitch: 'Elle tient le budget, la marge et les commandes fournisseurs.',
    agents: ids(43, 14, 15, 18, 19, 45) },
  { id: 'risques', nom: 'Risques et changements', chef: 'Nora', genre: 'f', role: 'Responsable risques et modifications', couleur: '#F87171',
    pitch: 'Elle repère ce qui peut mal tourner et instruit chaque demande de modification.',
    agents: ids(8, 10, 11, 9, 12, 53) },
  { id: 'qualite', nom: 'Qualité et réception', chef: 'Léa', genre: 'f', role: 'Responsable qualité et réception', couleur: '#2DD4BF',
    pitch: "Elle vérifie que ce qui est livré correspond à ce qui est demandé, jusqu'à la clôture.",
    agents: ids(38, 46, 47, 48, 57, 6) },
  { id: 'equipe', nom: 'Équipe et réunions', chef: 'Sofia', genre: 'f', role: 'Responsable équipe et relations', couleur: '#C084FC',
    pitch: "Elle organise l'équipe, les réunions et la relation avec les personnes concernées.",
    agents: ids(23, 24, 5, 50, 44, 49, 25, 22, 21, 55) },
  { id: 'pilotage', nom: 'Pilotage', chef: 'Marc', genre: 'm', role: 'Responsable des rapports', couleur: '#22D3EE',
    pitch: 'Il résume où en est le projet : rapport de la semaine, du mois, comité, vue de tous vos projets.',
    agents: ids(16, 17, 56, 7, 28, 29, 30, 26, 27) },
  { id: 'documents', nom: 'Documentation', chef: 'Idris', genre: 'm', role: 'Responsable des documents', couleur: '#FB923C',
    pitch: 'Il reçoit chaque fichier, le range, le trace, et contrôle tout document avant remise.',
    agents: ids(54) },
]

// Skills d'appui hors catalogue : profil chantier (plugins opc-agents, opc-complements,
// contract-manager) et appuis communs à tous les projets.
const renforts = {
  direction: { tous: ['abema-socle', 'pmbok-hybrid', 'pmbok8-conformite'], opc: ['abema-profil-construction-opc', 'opc-socle'] },
  offres: { tous: [], opc: ['opc-contrat', 'opc-attributions', 'cm-revue-marche', 'cm-coherence-interlots', 'cm-echeances-forclusions', 'cm-garanties-paiements', 'cm-risques-parties'] },
  planning: { tous: [], opc: ['opc-planning', 'opc-jalons', 'opc-projection', 'opc-graphe', 'opc-vue3d', 'opc-intemperies', 'audit-mpp-p6'] },
  budget: { tous: [], opc: [] },
  risques: { tous: [], opc: ['cm-modifications-reclamations'] },
  qualite: { tous: [], opc: ['opc-reception'] },
  equipe: { tous: [], opc: ['opc-cr-rida', 'opc-courriers', 'opc-mobilisation'] },
  pilotage: { tous: ['codes-visuels'], opc: ['opc-reporting-moa', 'opc-suivi-hebdo'] },
  documents: { tous: ['humanizer', 'zero-trace-ia', 'finition-supports'], opc: ['opc-protocole-arrivee', 'opc-appros-ged', 'opc-visa'] },
}

// Table de routage de l'orchestrateur (section 4).
const R = (q, ...n) => ({ q, agents: ids(...n) })
const routage = [
  R("analyse le DCE, appel d'offres, dossier de consultation, qu'est-ce qu'on nous demande", 31),
  R('analyse ce contrat, clauses à risque', 32),
  R('on y va ou pas, go no go', 33),
  R('chiffre ce projet, étude de prix', 34),
  R('rédige le mémoire technique, note méthodologique', 35),
  R("vérifie l'offre avant dépôt, tout est prêt pour déposer", 36),
  R("on a gagné l'affaire, passation", 37),
  R('approche prédictive, adaptative ou hybride, on démarre un projet, par où commencer', 1),
  R('question sur le projet en cours', 2),
  R('charte du projet, découpage en livrables', 3, 4),
  R('recueille les besoins, liste des exigences', 38),
  R('fais le planning, chemin critique', 39),
  R('audite ce planning, compare les deux plannings', 40),
  R('avancement de la semaine, planning à six semaines', 51),
  R('jalons contractuels, pénalités de retard', 52),
  R('risque sur la date de fin, suivi des jalons', 13, 20),
  R("convertis le mpp en excel, je n'ai pas MS Project", 41),
  R('migre vers P6, XER, Primavera', 42),
  R('fais le budget, marge du projet', 43),
  R('valeur acquise, écarts, risque de dépasser le budget', 15, 18, 19, 14),
  R('plan de charge, on manque de monde', 44),
  R("conflit dans l'équipe, charte d'équipe", 49),
  R('qui décide quoi, matrice des responsabilités', 25),
  R('consulte des fournisseurs, sous-traitance', 45),
  R('plan qualité, non-conformité', 46),
  R('travaux supplémentaires, hors périmètre', 47),
  R('procès-verbal, réserves, réception', 48),
  R('avenant, le client change', 53),
  R('nouveau fichier, où en sont les validations', 54),
  R('ordre du jour, compte rendu de réunion', 22, 21),
  R('qui doit faire quoi, actions en retard', 55),
  R('parties prenantes, engagement, plan de communication', 23, 24, 5),
  R('le client est mécontent, nos messages passent-ils', 50),
  R('trouver, enregistrer et traiter les risques', 10, 8, 11),
  R('probabilité de tenir la date, risques qui se dégradent', 12, 9),
  R('statut de la semaine, synthèse de direction', 16, 17),
  R('rapport mensuel, comité de pilotage', 56),
  R("version PDF d'un livrable", 7),
  R('clôturer le projet, fin de projet', 57),
  R("retour d'expérience", 6),
  R('vue multi-projets, priorités, projets qui se bloquent', 28, 29, 30),
]

// Besoins fréquents proposés à l'accueil.
const C = (label, ...n) => ({ label, agents: ids(...n) })
const raccourcis = {
  tous: [
    C("On a un appel d'offres", 31, 32, 33),
    C('On démarre un projet', 1, 3, 23),
    C('Faire le planning', 39, 40),
    C('Faire le budget', 43, 34),
    C('Compte rendu de réunion', 21, 55),
    C('Le client change sa demande', 53, 47),
    C("Un risque m'inquiète", 8, 10, 11),
    C('Rapport de la semaine', 16, 51),
    C('Clôturer le projet', 57, 48, 6),
  ],
  opc: [
    C('Analyser le marché', 32),
    C('Registre des jalons', 52),
    C('Auditer un planning', 40),
    C('Dépouiller les comptes rendus', 55),
    C('Avancement et six semaines', 51),
    C('Réserves et OPR', 48),
    C('Travaux modificatifs', 53),
    C("Rapport mensuel, note d'alerte", 56),
    C('Nouveau fichier reçu', 54),
  ],
}

// Passages de relais par étape (section 3 de l'orchestrateur).
const relais = {
  E1: [
    'AG-54 reçoit le dossier de consultation et le route vers AG-31.',
    'AG-31 remet la synthèse et la matrice des exigences ; les pièces contractuelles partent à AG-32.',
    "AG-33 note l'affaire avec la synthèse et les clauses à risque. Le dirigeant décide.",
    "Go : AG-34 chiffre depuis la matrice des exigences ; AG-35 répond aux critères de choix, avec un planning prévisionnel d'offre fait par AG-39.",
    'AG-36 pointe chaque pièce contre la liste à remettre. Un écart éliminatoire bloque le dépôt. Le dirigeant dépose.',
    "No-go : la décision motivée rejoint l'historique des affaires.",
  ],
  E2: [
    "AG-37 trace chaque engagement de l'offre, signale les écarts entre offre et contrat signé et transfère les risques à AG-08.",
    "AG-01 propose l'approche ; le dirigeant valide.",
    "AG-03 finalise la charte depuis le projet de charte d'AG-37 ; le dirigeant et le client la signent.",
    "AG-23 ouvre le registre avec les interlocuteurs de l'offre.",
    'AG-22 prépare la réunion de passation ; la fiche projet passe au statut « contrat signé ».',
  ],
  E3: [
    "AG-38 part de la matrice d'AG-31 et du contrat ; le client valide la liste.",
    'AG-04 découpe le périmètre validé.',
    "AG-39 planifie depuis le découpage ; les jalons viennent du référentiel d'AG-32 et AG-52 ouvre leur registre.",
    'AG-44 charge le planning ; AG-45 cale les commandes sur les dates de besoin.',
    "AG-43 passe de l'étude de prix d'AG-34 au budget de réalisation, avec des réserves tirées du registre des risques.",
    'AG-10 alimente AG-08 ; AG-11 traite chaque risque ; AG-12 mesure la probabilité de tenir la date.',
    'AG-24 et AG-05 partent du registre des parties prenantes ; AG-25 fixe un décideur par décision.',
    'Le dirigeant valide planning et budget : ils deviennent les références de mesure.',
  ],
  E4: [
    "AG-54 reçoit chaque document et le route vers l'agent compétent.",
    "AG-22 part des actions ouvertes d'AG-55 ; AG-21 rédige ; AG-55 extrait actions et décisions.",
    "AG-46 place les points d'arrêt dans le planning ; une non-conformité qui touche le périmètre part à AG-47.",
    "AG-45 suit les commandes contre les dates de besoin ; AG-49 traite rôles, points d'équipe et tensions.",
  ],
  E5: [
    "Chaque semaine, AG-51 consolide l'avancement et le transmet à AG-40 et à AG-52, qui chiffre écarts et pénalités.",
    'AG-13 et AG-20 travaillent sur la même date de situation.',
    "AG-43 suit réel, engagé et coût final chaque mois ; AG-15, AG-18, AG-19 et AG-14 l'éclairent.",
    'AG-47 détecte un travail non prévu ; AG-53 instruit et chiffre avec AG-34 ; après décision écrite, AG-39 et AG-43 mettent à jour les références.',
    'AG-09 et AG-50 signalent les dérives hors chiffres.',
    "AG-16 et AG-17 restituent chaque semaine ; AG-56 produit le mensuel, le comité et la note d'alerte dès qu'une alerte bloquante apparaît.",
  ],
  E6: [
    "AG-48 prépare la réception depuis les critères d'acceptation d'AG-38. Le client signe ; les réserves sont suivies jusqu'à leur levée.",
    'AG-57 vérifie la levée, solde fournisseurs et facture finale avec AG-45 et AG-43, archive avec AG-54 et programme les garanties.',
    "AG-06 anime le retour d'expérience ; AG-33 et AG-34 le reprennent pour les offres suivantes.",
  ],
}

// Liens amont → aval tirés des relais.
const E = (a, b) => ids(a, b)
const liens = [
  E(54, 31), E(31, 32), E(31, 33), E(32, 33), E(33, 34), E(33, 35), E(39, 35), E(34, 36), E(35, 36),
  E(37, 8), E(1, 3), E(37, 3),
  E(31, 38), E(38, 4), E(4, 39), E(32, 39), E(39, 52), E(39, 44), E(39, 45), E(34, 43), E(8, 43),
  E(10, 8), E(8, 11), E(8, 12), E(23, 24), E(23, 5),
  E(55, 22), E(22, 21), E(21, 55), E(46, 47),
  E(51, 40), E(51, 52), E(15, 43), E(18, 43), E(19, 43), E(14, 43), E(47, 53), E(53, 34), E(53, 39), E(53, 43),
  E(38, 48), E(48, 57), E(57, 6), E(6, 33), E(6, 34),
]

// Contrôles de cohérence : chaque agent dans un pôle et un seul, chaque ID cité existe.
const connus = new Set(agents.map((a) => a.id))
const places = poles.flatMap((p) => p.agents)
if (places.length !== agents.length || new Set(places).size !== agents.length) {
  throw new Error(`Répartition des pôles incohérente : ${places.length} places pour ${agents.length} agents`)
}
for (const id of [...places, ...routage.flatMap((r) => r.agents), ...liens.flat(), ...Object.values(raccourcis).flat().flatMap((c) => c.agents)]) {
  if (!connus.has(id)) throw new Error('ID inconnu : ' + id)
}
for (const t of Object.values(relais).flat()) {
  for (const m of t.match(/AG-\d\d/g) || []) if (!connus.has(m)) throw new Error('ID inconnu dans un relais : ' + m)
}

const data = {
  meta: { catalogue: cat.meta.version, dateCatalogue: cat.meta.date, genere: new Date().toISOString().slice(0, 10) },
  etapes: cat.etapes.map((e) => ({ id: e.id, nom: e.nom, objet: e.objet })),
  skills: Object.fromEntries(cat.skills.map((s) => [s.id, s.role])),
  agents, poles, renforts, routage, raccourcis, relais, liens,
}

const json = JSON.stringify(data).replace(/</g, '\\u003c')
const html = readFileSync(tplPath, 'utf8').replace('__DATA__', () => json)
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, html, 'utf8')
const n = (s) => agents.filter((a) => a.statut === s).length
console.log(`OK ${outPath} — ${agents.length} agents (${n('A')} actifs, ${n('D')} en déploiement, ${n('N')} nouveaux), ${poles.length} pôles, ${(html.length / 1024).toFixed(0)} Ko`)
