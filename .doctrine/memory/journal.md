# Journal
> Trace des sessions de travail.

## Format
**[DATE] - Session**
- **Objectif** : Ce qui était prévu
- **Réalisé** : Ce qui a été fait
- **Décisions prises** : Renvoi vers decisions.md si besoin
- **Prochaine session** : Ce qui est prévu

---

## 2026-05-08 — Session 2

- **Objectif** : Compléter les fichiers manquants, préparer le projet pour la connexion Supabase
- **Réalisé** :
  - Ajout `app/(app)/projects/[id]/page.tsx` (redirect → /kanban)
  - Ajout `app/api/webhooks/n8n/route.ts` (endpoint sécurisé par `x-n8n-secret`)
  - Création `.env.local` avec placeholders
  - Build : 20 routes, 0 erreurs TypeScript
  - `resume_session.md` créé
- **Décisions prises** : Aucune nouvelle
- **Prochaine session** : Connecter Supabase (Step 2) — nécessite les credentials de l'utilisateur

---

## 2026-06-03 — Session Frontend Refonte (19 tâches)

- **Objectif** : Implémenter le plan frontend refonte — 3 priorités : Copilote IA sidebar, dashboard Parsons-style, onboarding PMBOK tailoring
- **Réalisé** :
  - **Phase 0 — Infrastructure partagée** (Tasks 1–5) :
    - `types/copilote.ts` : ajout AgentId, AgentConfig, AGENTS[6], PLAN_LIMITS mis à jour (models Haiku/Sonnet/Opus par plan)
    - `app/api/user/plan/route.ts` : endpoint GET cached 60s
    - `hooks/useAiAgent.ts` : canUseAgent, activeAgent, currentPlan, getRemainingQuota
    - `app/api/ai-agent/route.ts` : log agentId dans ai_interactions
    - `AppSidebar.tsx` + `app/(app)/layout.tsx` : Copilote IA + Rapports dans nav, plan badge
  - **Phase 1 — Copilote IA** (Tasks 6–9) :
    - `components/copilote/AgentSelector.tsx` : sidebar agents plan-gatés + barre quota
    - `CopiloteIA.tsx` : prop activeAgent, header agent+model
    - `WorkflowTriggers.tsx` : gate plan team uniquement
    - `CopilotePageClient.tsx` + page copilote refactorisée
  - **Phase 2 — Dashboard** (Tasks 10–16) :
    - `lib/dashboard/metrics.ts` : computeProjectMetrics (SPI, RAG, EVM BAC/PV/EV/SV/EAC, sparkline, jalons)
    - `KpiCards.tsx`, `Sparkline.tsx`, `ProjectDashboard.tsx` (Parsons-style dark navy)
    - Dashboard page : 4 KPI cards cross-projets
    - Tab wrappers : WorkPackagesTab, RisksTab, StakeholdersTab
    - `ProjectDetailClient.tsx` + page `/dashboard/projects/[id]` unifiée (5 onglets)
  - **Phase 3 — Onboarding** (Tasks 17–18) :
    - `useOnboardingStore.ts` : TailoringAnswers, updateTailoring, recommendApproach()
    - Page onboarding : wizard 4 étapes light-theme avec PMBOK tailoring
  - **Phase 4 — Vérification** (Task 19) : build propre, 32 routes, 0 erreur TypeScript
- **Décisions prises** :
  - Branche `feat/frontend-refonte` dans `.worktrees/frontend-refonte/`
  - Model tiering : Lite=Haiku, Solo=Sonnet, Pro+Team=Opus-4.5
  - WorkflowTriggers : plan optionnel avec fallback API (meilleur que spec required-only)
- **Prochaine session** : Merger `feat/frontend-refonte` → `main` + créer PR, ou tester en local d'abord

---

## 2026-06-03 — Session Corrections Audit

- **Objectif** : Appliquer corrections audit P0→P3 (accessibilité, tokens CSS, SEO, polices, hamburger mobile)
- **Réalisé** :
  - P0 (labels a11y) : déjà conforme — login/signup ont déjà Label+htmlFor corrects
  - P1.2 : globals.css tokens `:root` + `@theme inline` (Tailwind v4, pas de tailwind.config.ts)
  - P1.2 : button.tsx ghost `hover:bg-slate-100` → `hover:bg-white/10`
  - P1.3 : MarketingHeader.tsx (nouveau client component) — nav + hamburger mobile
  - P1.4 : table comparaison — `<caption sr-only>`, aria-label check/dash
  - P1.5 : layout.tsx — OG + Twitter metadata
  - P1.6 : app/robots.ts + app/sitemap.ts créés
  - P1.7 : mentions-legales — placeholders SIRET/forme juridique
  - P2.8 : focus-visible dans MarketingHeader.tsx
  - P2.9 : next/font Big_Shoulders + Mulish (la police s'appelle Big_Shoulders, pas Big_Shoulders_Display)
  - P2.10 : footer page.tsx — liens légaux ajoutés
  - P3.11 : pricing Pro → border-2 border-amber-400/60 + badge amber
  - P3.12 : H1 `<br/>` → `{' '}` + textWrap balance
  - 0 erreur TypeScript
- **Décisions prises** :
  - og-image.png à créer manuellement (1200×630) → public/
  - MarketingHeader extrait en client component pour conserver metadata serveur
- **Prochaine session** : Créer og-image.png, merger feat/frontend-refonte → main, WF5 N8N

---

## 2026-12-10 — Interface multi-agents (maquette HTML)

- **Objectif** : Créer une interface multi-agents ABEMA, simple, pour tout type de projet, avec des noms, des rôles et une organisation.
- **Réalisé** :
  - Inventaire : catalogue `abema-pm-agents` 1.1.0 (57 agents, 17 skills, chaîne en 6 étapes), registre des livrables Projecttech (circuit arrivée, agent, finition, visa), Copilote de l'app (6 agents, prompt unique).
  - Maquette `docs/maquettes/ABEMA_OUTIL-AGENTS_GLOBAL_A_20261210.html` : accueil avec recherche de besoin, organigramme (direction et 8 pôles), parcours en 6 étapes avec relais, fiche agent, fiche de mission à copier, suivi des missions, mode clair et sombre, affichage téléphone.
  - Générateur `docs/maquettes/source/build.mjs` et `template.html` : lit `catalogue.json`, contrôle que chaque agent est dans un pôle et un seul.
  - Vérifié dans le navigateur : recherche, fiche, ajout et avancement d'une mission, mode clair, largeur 375 px, aucune erreur console.
- **Décisions prises** : voir `decisions.md` du 2026-12-10.
- **Limites** : la maquette ne lance pas les agents, elle prépare la fiche à coller dans Claude. Les sources des plugins opc-agents, contract-manager et codes-visuels n'ont pas été trouvées sur le poste : leurs skills figurent par leur nom seul.
- **Prochaine session** : retours d'Abdallah sur la maquette, puis intégration dans le SaaS.

---

## 2026-12-10 (suite) — Équipe d'agents qui fonctionne dans l'app

- **Objectif** : Dépôt de documents par agent, livrables au bon format, résumé PowerPoint clair.
- **Réalisé** :
  - Branche `feat/equipe-agents`. Pages `/dashboard/equipe`, `/dashboard/equipe/[agentId]`, `/dashboard/equipe/missions`, entrée de menu.
  - Moteur `lib/agents/` : consigne par agent, lecture PDF, Word, Excel, CSV, texte, image, réponse structurée, modèle `claude-opus-5-5`.
  - Rendus à la demande : PowerPoint (résumé), Word, Excel.
  - Migration `002_agent_missions.sql` écrite, non appliquée.
  - Contrôles : `tsc`, `eslint`, `next build` sans erreur ; lecture des 4 formats OK ; diapositives relues ; écrans vus sur ordinateur et à 375 px.
- **Décisions prises** : voir `decisions.md` du 2026-12-10 (suite).
- **Limites** : aucune mission réelle n'a tourné (clé Claude refusée, migration non appliquée, pas de session connectée). Pas de PDF ni de fichier MS Project en sortie. Le Copilote n'a pas été touché.
- **Prochaine session** : appliquer la migration, remplacer la clé, faire tourner une vraie mission de bout en bout.

---

## 2026-12-10 (fin) — Base Supabase remise en route

- **Réalisé** : projet « Abema-pm » réactivé (il était en pause) ; migration 002 appliquée (tables `agent_documents`, `agent_missions`, espace privé `agent-documents`) ; migration 003 appliquée (un membre lit sa propre organisation). Chaque action avec l'accord d'Abdallah.
- **Contrôlé** : sécurité par utilisateur active ; sans connexion, lecture vide et écriture refusée ; un membre voit sa seule organisation.
- **Appris** : la base en ligne ne suit pas `001_initial_schema.sql`. Vérifier fonctions, colonnes et règles en ligne avant d'écrire une migration.
- **Reste ouvert** : clé Claude refusée ; `status_reports` sans sécurité par ligne ; essai complet connecté.

---
