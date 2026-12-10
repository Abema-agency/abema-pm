# Blockers
> Ce qui bloque ou a bloqué — pour ne pas retomber dedans.

## Format
**[DATE] - Titre du blocage**
- **Symptôme** : Ce qui s'est passé
- **Cause** : Pourquoi ça a bloqué
- **Résolution** : Comment c'a été résolu (ou statut si ouvert)
- **Statut** : `ouvert` | `résolu` | `contourné`

---

**[2026-12-10] - Clé Claude refusée en local**
- **Symptôme** : L'essai du moteur de mission s'arrête sur « La clé d'accès à Claude est refusée ». Un appel direct à l'API renvoie 401 `invalid x-api-key`.
- **Cause** : La valeur `ANTHROPIC_API_KEY` de `.env.local` n'est plus valide (révoquée ou remplacée). Sa forme est correcte.
- **Résolution** : À faire par Abdallah : créer une clé dans la console Anthropic, la coller dans `.env.local` et dans les variables Vercel.
- **Statut** : `ouvert`

**[2026-12-10] - Migration 002 non appliquée**
- **Symptôme** : Les pages Équipe affichent « actifs dès que la base de données sera mise à jour ». Dépôt et missions désactivés.
- **Cause** : `supabase/migrations/002_agent_missions.sql` n'est pas passée sur le projet Supabase. Elle attend l'accord d'Abdallah.
- **Résolution** : Appliquée le 2026-12-10 (migration `agent_missions`). La base en ligne n'avait pas la fonction `update_updated_at()` : la migration la crée. Contrôlé : sécurité par utilisateur active, espace privé, lecture vide et écriture refusée sans connexion.
- **Statut** : `résolu`

**[2026-12-10] - `tsc` en erreur après suppression d'une route**
- **Symptôme** : `tsc` cherche une page supprimée dans `.next/dev/types/validator.ts`.
- **Cause** : Cache du serveur local.
- **Résolution** : Arrêter le serveur, supprimer `.next/dev`, relancer `tsc`.
- **Statut** : `résolu`

---

**[2026-12-10] - Projet Supabase « Abema-pm » en pause**
- **Symptôme** : La migration 002 ne passe pas : « Database is possibly not accessible ». Supabase affiche le projet « Abema-pm » (eu-central-1) au statut INACTIVE. Les cinq autres projets du compte le sont aussi.
- **Cause** : Projet mis en pause (inactivité). Tant qu'il l'est, la connexion à l'app ne peut pas fonctionner non plus, en local comme en ligne.
- **Résolution** : Projet réactivé le 2026-12-10 avec l'accord d'Abdallah. Compter 10 à 15 minutes avant que la base réponde.
- **Statut** : `résolu`

---

**[2026-12-10] - Le plan de l'organisation n'est pas lisible par l'app**
- **Symptôme** : Tout utilisateur est traité comme plan « lite » : 5 demandes par jour, Copilote et missions confondus.
- **Cause** : La table `organizations` a la sécurité par ligne activée sans aucune règle. L'app ne peut donc pas lire `plan`. La base en ligne ne suit pas `001_initial_schema.sql` (6 migrations propres, aucune fonction dans `public`).
- **Résolution** : Règle `organizations_member_read` ajoutée le 2026-12-10 avec l'accord d'Abdallah (`supabase/migrations/003_organizations_member_read.sql`). Lecture seule. Contrôlé : un membre voit sa seule organisation, un membre sans organisation et un visiteur n'en voient aucune. Un profil sans organisation reste en plan lite.
- **Statut** : `résolu`

**[2026-12-10] - `status_reports` sans sécurité par ligne**
- **Symptôme** : Supabase signale la table `status_reports` ouverte à toute personne qui a la clé publique.
- **Cause** : Choix passé, migration `disable_rls_status_reports_for_n8n`.
- **Résolution** : À décider par Abdallah : réactiver la sécurité avec des règles, et faire passer N8N par la clé de service.
- **Statut** : `ouvert`

---

**[2026-12-10] - Mise en ligne Vercel en échec depuis début septembre 2026**
- **Symptôme** : Après la fusion de la PR 1, le déploiement de production échoue. Les quatre précédents aussi. La dernière mise en ligne réussie date d'environ le 10 août 2026 : le site en ligne est resté sur cette version.
- **Cause** : L'article automatique `content/blog/spi-cpi-evm-guide.mdx` a un bloc `<Callout>` mal formé (balises collées au texte). La construction s'arrête sur cette page. L'aperçu de la branche passait parce qu'elle ne contenait pas cet article.
- **Résolution** : Balises remises sur leurs propres lignes, branche `fix/blog-mdx-callout`. `next build` passe en local (46 pages). Fusionné dans `main` le 2026-12-10 (PR 2, commit `d12deef`), avec l'accord d'Abdallah. Production de nouveau en ligne : article corrigé en 200, nouvelles routes présentes.
- **À faire ensuite** : corriger l'automatisation N8N qui écrit les articles, pour qu'elle mette les balises `<Callout>` sur leurs propres lignes.
- **Statut** : `résolu` (reste à corriger l'automatisation N8N)

---
