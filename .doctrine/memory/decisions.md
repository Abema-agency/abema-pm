# Decisions
> Choix structurants du projet — ne pas revenir dessus sans raison explicite.

## Format
**[DATE] - Titre du choix**
- **Contexte** : Pourquoi ce choix s'imposait
- **Décision** : Ce qui a été retenu
- **Alternatives écartées** : Ce qui a été rejeté et pourquoi
- **Impact** : Ce que ça change concrètement

---

**[2026-12-10] - Interface multi-agents : maquette HTML d'abord, SaaS ensuite**
- **Contexte** : Le catalogue `abema-pm-agents` compte 57 agents, l'app n'en montre que 6 et leur donne à tous le même prompt (`app/api/ai-agent/route.ts` ignore `agentId`).
- **Décision** : Abdallah retient une maquette HTML autonome pour valider le visuel et l'organisation, puis l'intégration dans le SaaS. Organisation : une direction et 8 pôles, un prénom par chef de pôle (Salma, Hugo, Yanis, Clara, Nora, Léa, Sofia, Marc, Idris). Les 57 agents gardent leur ID et leur nom de catalogue.
- **Alternatives écartées** : page SaaS directe (trop lourd sans visuel validé) ; prénoms pour les 57 agents (contraire à la règle « ne renomme aucun agent » de l'orchestrateur).
- **Impact** : La maquette se régénère depuis `catalogue.json` par `docs/maquettes/source/build.mjs`. La répartition des pôles, le routage et les relais de ce script servent de base à l'intégration.

---

**[2026-12-10] - Équipe d'agents : version qui fonctionne dans le SaaS**
- **Contexte** : Abdallah veut un dépôt de documents par agent et de vrais livrables. Une page HTML seule ne peut pas appeler Claude sans exposer la clé.
- **Décision** : La version qui fonctionne vit dans l'app `abema-pm`. Les documents vont dans un espace Supabase privé, rangés par utilisateur et par agent. Le résultat d'une mission est stocké en données (résumé, livrables, manques). Les fichiers PowerPoint, Word et Excel sont fabriqués au téléchargement. Modèle `claude-opus-5-5`, effort moyen. Le dirigeant valide chaque mission.
- **Alternatives écartées** : stocker les fichiers produits (doublon, mention de validation figée) ; monter le SDK Anthropic en version 1.x (saut majeur, hors sujet) ; laisser Claude écrire directement des fichiers binaires (mise en page non maîtrisée).
- **Impact** : Une mission coûte un appel Claude, compté dans la limite journalière du plan. Changer la mise en page ne demande pas de relancer les missions. Sans repli automatique : si Claude refuse une demande, l'écran le dit.

---
