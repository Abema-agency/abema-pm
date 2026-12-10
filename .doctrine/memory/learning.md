# Learning
> Ce qui change la façon de travailler sur ce projet.

## Format
**[DATE] - Ce que j'ai appris**
- **Contexte** : Situation qui a généré l'apprentissage
- **Apprentissage** : Ce qui change
- **Application** : Comment l'appliquer désormais

---

**[2026-12-10] - La base en ligne ne suit pas les fichiers de migration du dépôt**
- **Constat** : `supabase/migrations/001_initial_schema.sql` décrit une fonction `update_updated_at()` et des règles qui n'existent pas en ligne. La base a son propre historique (6 migrations passées par le tableau de bord ou le connecteur).
- **Règle** : avant d'écrire une migration, lire l'état réel en ligne (fonctions, colonnes, règles de sécurité). Ne pas se fier au fichier 001.

---
