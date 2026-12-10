# Résumé de session — Abema PM

## Dernière mise à jour : 2026-12-10

## Session 2026-12-10 (suite) — Équipe d'agents qui fonctionne dans l'app

Demande d'Abdallah : un dépôt de documents par agent, des livrables au bon format, un résumé PowerPoint clair.

### Ce qui a été fait
- Branche `feat/equipe-agents`, commit `b360bfc`, poussée sur GitHub. PR ouverte vers `main` : https://github.com/Abema-agency/abema-pm/pull/1 fusionnée dans `main` le 2026-12-10 (commit `1687cbe`), avec l'accord d'Abdallah. Raccourci créé sur le bureau : « ABEMA PM - Équipe d'agents » vers `pm.abemaagency.com/dashboard/equipe`. Laissés hors commit : `.claude/settings.local.json`, `.claude/worktrees/`, `.superpowers/`.
- Page `/dashboard/equipe` : recherche « Que voulez-vous faire ? », raccourcis, 9 pôles, 57 agents. Entrée « Équipe d'agents » dans le menu.
- Page `/dashboard/equipe/[agentId]` : dépôt de documents propre à l'agent (PDF, Word, Excel, CSV, texte, image, 10 Mo par fichier, 8 par mission), demande, lancement, suivi en direct, résultat, téléchargements, bouton « Valider », historique.
- Page `/dashboard/equipe/missions` : à valider, validé, à relancer.
- Moteur `lib/agents/` : consigne propre à chaque agent tirée de sa fiche, lecture des documents, réponse structurée (résumé, livrables, manques), modèle `claude-opus-5-5`.
- Fichiers produits à la demande : résumé PowerPoint, Word pour les notes, Excel pour les tableaux. Nom `ABEMA_<AG-xx>_<titre>_A_<date>`. Mention « Projet à valider » puis « Validé par le dirigeant ».
- Routes `app/api/agents/run` (flux de progression) et `app/api/agents/missions/[id]/download`.
- Migration `supabase/migrations/002_agent_missions.sql` écrite : tables `agent_documents`, `agent_missions`, espace de stockage privé `agent-documents`, sécurité par utilisateur.

### Vérifié
- `tsc`, `eslint`, `next build` : sans erreur.
- Lecture des 4 formats de documents : OK sur des fichiers fictifs.
- PowerPoint, Word, Excel générés depuis des données fictives, diapositives relues à l'œil. Exemples dans `docs/maquettes/exemples/`.
- Écrans vus sur ordinateur et à 375 px, sans erreur console (page d'aperçu temporaire, supprimée).

### Non vérifié
- Aucune mission réelle n'a tourné : la clé `ANTHROPIC_API_KEY` de `.env.local` est refusée par Anthropic (401).
- Dépôt, lancement et téléchargement en conditions réelles : je n'étais pas connecté à l'app.

### Base Supabase (fait en fin de session)
- Projet « Abema-pm » réactivé (il était en pause) et migration 002 appliquée, avec l'accord d'Abdallah.
- Contrôlé : 2 tables avec sécurité par utilisateur, espace privé `agent-documents` (10 Mo), lecture vide et écriture refusée sans connexion.
- Règle de lecture ajoutée sur `organizations` (migration 003) : l'app lit de nouveau le plan. Un profil sans organisation reste en plan lite (5 demandes par jour).
- Constat ouvert : `status_reports` sans sécurité par ligne (choix passé pour N8N). Détail dans `.doctrine/memory/blockers.md`.

### Fichiers créés ou modifiés
- `lib/agents/` : `equipe.json`, `catalogue.ts`, `types.ts`, `prompt.ts`, `limits.ts`, `documents.ts`, `run.ts`, `render/common.ts`, `render/docx.ts`, `render/xlsx.ts`, `render/pptx.ts` (NOUVEAUX)
- `app/api/agents/run/route.ts`, `app/api/agents/missions/[id]/download/route.ts` (NOUVEAUX)
- `app/(app)/dashboard/equipe/page.tsx`, `[agentId]/page.tsx`, `missions/page.tsx` (NOUVEAUX)
- `components/equipe/AgentCard.tsx`, `EquipeClient.tsx`, `AgentWorkspace.tsx`, `MissionResult.tsx` (NOUVEAUX)
- `supabase/migrations/002_agent_missions.sql` (NOUVEAU, appliqué), `003_organizations_member_read.sql` (NOUVEAU, appliqué)
- `components/layout/AppSidebar.tsx`, `types/supabase.ts`, `package.json`, `package-lock.json` (docx, exceljs, pptxgenjs, mammoth)
- `.claude/launch.json` (NOUVEAU, lancement local), `docs/maquettes/exemples/` (NOUVEAU)

### Mise en ligne (fin de session)
- La production Vercel échoue depuis début septembre 2026 : article `content/blog/spi-cpi-evm-guide.mdx` mal formé. Corrigé et fusionné dans `main` (PR 2, commit `d12deef`). Production de nouveau en ligne le 2026-12-10.
- La page Équipe est en ligne sur `pm.abemaagency.com/dashboard/equipe` (vérifié sans connexion : redirection vers la connexion, routes d'agents présentes). Non vérifié une fois connecté.
- À faire : corriger l'automatisation N8N des articles (balises `<Callout>` sur leurs propres lignes), sinon la production recassera.

### 3 prochaines étapes
1. Remplacer la clé `ANTHROPIC_API_KEY` dans `.env.local` (et sur Vercel). Décider du sort de `status_reports` (sécurité par ligne désactivée pour N8N).
2. Faire tourner une vraie mission de bout en bout, connecté : dépôt, lancement, trois fichiers, validation. Corriger ce qui ressort.
3. Décider du sort du Copilote (6 agents, même consigne) et des formats manquants : PDF en sortie, fichier MS Project.

## Session 2026-12-10 — Interface multi-agents (maquette HTML)

### Ce qui a été fait
- Inventaire des sources : catalogue `abema-pm-agents` 1.1.0 (57 agents, chaîne en 6 étapes, `Desktop\Abema PM\05_plugins`), registre des livrables Projecttech, Copilote de l'app.
- Choix d'Abdallah : maquette HTML autonome d'abord, intégration SaaS ensuite ; prénoms pour les 9 chefs de pôle, les 57 agents gardent ID et nom de catalogue.
- Maquette livrée : accueil « Que voulez-vous faire ? » avec recherche de besoin, organigramme (Salma à la direction, 8 pôles), parcours en 6 étapes avec relais, fiche agent, fiche de mission à copier dans Claude, suivi des missions jusqu'à la validation, type de projet « tous secteurs » ou « chantier », mode clair et sombre, affichage téléphone.
- Vérifiée dans le navigateur (ordinateur et 375 px), aucune erreur console.
- Constat : `app/api/ai-agent/route.ts` ignore `agentId` pour le prompt. Les 6 agents du Copilote répondent avec le même prompt.

### Fichiers créés ou modifiés
- `docs/maquettes/ABEMA_OUTIL-AGENTS_GLOBAL_A_20261210.html` (NOUVEAU)
- `docs/maquettes/source/build.mjs` (NOUVEAU) — générateur depuis `catalogue.json`
- `docs/maquettes/source/template.html` (NOUVEAU)
- `.doctrine/memory/journal.md`, `.doctrine/memory/decisions.md`
- Rien n'est commité. HEAD détaché sur 4a8d42a (même commit que `main`).

### 3 prochaines étapes
1. Recueillir les retours d'Abdallah sur la maquette (prénoms, pôles, textes, couleurs).
2. Intégrer dans le SaaS sur une branche dédiée : page `/dashboard/equipe`, données tirées de `catalogue.json`, et un prompt propre à chaque agent dans `app/api/ai-agent/route.ts`.
3. Brancher le suivi des missions sur Supabase (aujourd'hui : mémoire du navigateur).

Les sections ci-dessous datent des sessions précédentes.

## Ce qui a été fait cette session

### Frontend Refonte — 19 tâches implémentées sur branche `feat/frontend-refonte`

**Phase 0 — Infrastructure partagée**
- `types/copilote.ts` : AgentId, AgentConfig, AGENTS[6 agents], PLAN_LIMITS avec models par plan (Haiku/Sonnet/Opus-4.5)
- `app/api/user/plan/route.ts` : endpoint GET plan utilisateur, cache 60s
- `hooks/useAiAgent.ts` : canUseAgent(), activeAgent, currentPlan, getRemainingQuota()
- `app/api/ai-agent/route.ts` : log agentId dans ai_interactions
- `AppSidebar.tsx` + `app/(app)/layout.tsx` : nav Copilote IA + Rapports, plan badge + upgrade CTA

**Phase 1 — Copilote IA**
- `components/copilote/AgentSelector.tsx` : sidebar agents plan-gatés + barre quota journalière
- `CopiloteIA.tsx` : prop activeAgent, header agent name + model
- `WorkflowTriggers.tsx` : gate plan team uniquement
- `CopilotePageClient.tsx` + page copilote refactorisée (layout 3 colonnes)

**Phase 2 — Dashboard**
- `lib/dashboard/metrics.ts` : computeProjectMetrics() — SPI, RAG, EVM (BAC/PV/EV/SV/EAC), sparkline 6 sem, jalons
- `KpiCards.tsx` : 4 cartes métriques dark navy avec couleurs RAG
- `Sparkline.tsx` : graphe 6 semaines planifié vs réel
- `ProjectDashboard.tsx` : vue exécutive style Parsons (3 sections + EVM + narratif)
- Dashboard page `/dashboard` : KPI cards cross-projets, lien ProjectCard → `/dashboard/projects/[id]`
- `WorkPackagesTab`, `RisksTab`, `StakeholdersTab` wrappers
- `ProjectDetailClient.tsx` + page `/dashboard/projects/[id]` : 5 onglets (Dashboard/WP/Risques/Parties/Copilote)

**Phase 3 — Onboarding**
- `useOnboardingStore.ts` : TailoringAnswers, updateTailoring(), recommendApproach()
- Page onboarding : wizard 4 étapes light-theme, PMBOK tailoring avec recommandation en temps réel

**Build final** : 32 routes, 0 erreur TypeScript ✅

## Fichiers modifiés / créés cette session

Branche : `feat/frontend-refonte` (`.worktrees/frontend-refonte/`)
Commits : 18 commits (1f66c23 → 3bce955)

Fichiers clés :
- `types/copilote.ts`
- `app/api/user/plan/route.ts` (NOUVEAU)
- `hooks/useAiAgent.ts`
- `app/api/ai-agent/route.ts`
- `components/layout/AppSidebar.tsx`
- `app/(app)/layout.tsx`
- `components/copilote/AgentSelector.tsx` (NOUVEAU)
- `components/copilote/CopiloteIA.tsx`
- `components/copilote/WorkflowTriggers.tsx`
- `components/copilote/CopilotePageClient.tsx` (NOUVEAU)
- `app/(app)/dashboard/copilote/page.tsx`
- `lib/dashboard/metrics.ts` (NOUVEAU)
- `components/dashboard/KpiCards.tsx` (NOUVEAU)
- `components/dashboard/Sparkline.tsx` (NOUVEAU)
- `components/dashboard/ProjectDashboard.tsx` (NOUVEAU)
- `components/dashboard/ProjectDetailClient.tsx` (NOUVEAU)
- `components/project/WorkPackagesTab.tsx` (NOUVEAU)
- `components/project/RisksTab.tsx` (NOUVEAU)
- `components/project/StakeholdersTab.tsx` (NOUVEAU)
- `app/(app)/dashboard/page.tsx`
- `app/(app)/dashboard/projects/[id]/page.tsx`
- `store/useOnboardingStore.ts`
- `app/(app)/onboarding/page.tsx`

## État du projet

✅ Site live : pm.abemaagency.com (main branch — pré-refonte)
✅ Branche refonte : feat/frontend-refonte (32 routes, build propre)
✅ Phase 0 (infra) : complète
✅ Phase 1 (Copilote IA) : complète
✅ Phase 2 (Dashboard Parsons) : complète
✅ Phase 3 (Onboarding PMBOK) : complète
⚠️ Merge non fait : feat/frontend-refonte → main pas encore mergé
⚠️ WF1-WF5 N8N : workflows pas encore créés dans n8n.abemaagency.com
⚠️ ANTHROPIC_API_KEY : vérifier dans Vercel prod (voir session précédente)

## Session 2026-06-04 — Corrections Audit (P1→P3)

### Fichiers modifiés
- `app/globals.css` — tokens `:root` + `@theme inline` sémantiques
- `components/ui/button.tsx` — ghost hover: slate-100 → white/10
- `components/layout/MarketingHeader.tsx` (NOUVEAU) — nav + hamburger mobile client
- `app/page.tsx` — MarketingHeader, table a11y, H1 textWrap, footer légal
- `app/layout.tsx` — next/font Big_Shoulders+Mulish, OG+Twitter metadata
- `app/robots.ts` (NOUVEAU)
- `app/sitemap.ts` (NOUVEAU)
- `app/(marketing)/legal/mentions-legales/page.tsx` — SIRET placeholder
- `app/(marketing)/pricing/page.tsx` — Pro badge amber

### Commits
- `6cac123` — P1+P2 (8 fichiers, 272 insertions)
- `97c1b16` — P3 (pricing Pro card)

### À faire encore
- Créer `public/og-image.png` (1200×630) manuellement
- Note: Big_Shoulders (pas Big_Shoulders_Display) dans ce Next.js

## Session 2026-06-09 — Architecture Blog MDX

### Fichiers créés/modifiés
- `content/blog/.gitkeep` (NOUVEAU) — dossier prêt pour WF6 N8N
- `lib/blog.ts` (NOUVEAU) — getAllPosts, getPostBySlug, getLatestPosts
- `components/blog/Callout.tsx` (NOUVEAU) — composant MDX summary/warning/info
- `app/blog/page.tsx` (NOUVEAU) — liste articles, ISR revalidate=3600
- `app/blog/[slug]/page.tsx` (NOUVEAU) — article MDX, SEO dynamique, ISR revalidate=3600
- `app/page.tsx` — import getLatestPosts + section teaser blog entre #personas et Features
- `package.json` — ajout next-mdx-remote@6, gray-matter@4, reading-time@1.5

### État build
- TypeScript : 0 erreur
- Build Next.js : clean, /blog (Static ISR) + /blog/[slug] (SSG) présents

## 3 prochaines étapes

### 1. Merger feat/frontend-refonte → main (priorité haute)
```bash
cd "C:\Users\jamilaaa\Desktop\Claude code\abema-pm"
git checkout main
git merge feat/frontend-refonte
git push origin main
```
Ou créer une PR GitHub si review souhaitée.

### 2. Tester en local avant merge (optionnel mais recommandé)
```bash
cd .worktrees/frontend-refonte
npm run dev
```
- `/dashboard/copilote` → vérifier sidebar agents + streaming
- `/dashboard` → vérifier 4 KPI cards
- `/dashboard/projects/[id]` → vérifier 5 onglets + vue Parsons
- `/onboarding` → vérifier wizard 4 étapes

### 3. Créer WF5 dans N8N (priorité business)
Voir session 2026-05-29 pour les détails de configuration.

## Notes techniques

- Model tiering : Lite=claude-haiku-4-5-20251001, Solo=claude-sonnet-4-6, Pro+Team=claude-opus-4-5
- WorkflowTriggers : `plan` prop optionnelle avec fallback fetch /api/user/plan
- ProjectDashboard : SPI gauge utilise `.replace('text-', 'bg-')` — fonctionne avec les classes Tailwind statiques
- `generated_by` field de `status_reports` pas dans les types TypeScript — régénérer avec `npx supabase gen types` si besoin
