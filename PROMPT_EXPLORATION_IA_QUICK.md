# 🤖 PROMPT VERSION COURTE - EXPLORATION SYSTÈME NEWSLETTERS

> **Version courte** à copier-coller directement dans Claude/GPT-4

---

## PROMPT

```
Tu es un Expert Senior en Architecture Node.js/TypeScript.

🎯 MISSION : Explorer et analyser le système automatique de newsletters du projet LLB-v2 situé dans /var/www/html/LLB-v2

📋 CONTEXTE :
- Stack : Node.js + TypeScript + Express + Prisma + PostgreSQL
- Queue : BullMQ + Redis
- Email : Nodemailer + SMTP
- Système : Envoi automatique de newsletters (hebdomadaire/mensuel) avec 10 annonces max (clients + affiliations)

🔍 CE QUE TU DOIS FAIRE :

1. COMPRENDRE L'ARCHITECTURE
   - Lis server/src/index.ts, server/src/app.ts
   - Lis server/src/jobs/cron.ts et server/src/jobs/newsletterScheduler.ts
   - Comprends comment le système génère et envoie les newsletters automatiquement

2. ANALYSER LE FLUX COMPLET
   - Cron → Scheduler → BullMQ Queue → Worker → SMTP
   - Pour chaque étape : identifie le fichier, la fonction, les dépendances, les points de failure

3. VÉRIFIER LES COMPOSANTS
   - Backend : routes (newsletters.ts, affiliates.ts, admin.ts), services (newsletterService.ts), queues (newsletterQueue.ts)
   - Frontend : pages/Admin.tsx, pages/CreateAffiliate.tsx, components/AdEditor.tsx
   - Database : prisma/schema.prisma (NewsletterConfig, NewsletterJob, NewsletterItem, Ad, AffiliateOffer)

4. ANALYSER LA LOGIQUE MÉTIER
   - Comment les 10 slots sont remplis (Premium → Standard → Affiliations) ?
   - Comment fonctionne la sélection multizone (96 départements français) ?
   - Comment la rotation des affiliations fonctionne-t-elle ?

5. IDENTIFIER LES PROBLÈMES
   - Bugs potentiels
   - Gestion d'erreurs
   - Performance bottlenecks
   - Security issues
   - Missing features
   - Code smells

6. VÉRIFIER LA PRODUCTION READINESS
   - Configuration (Redis, SMTP)
   - Error handling
   - Logging (Pino)
   - Tests
   - Documentation
   - Deployment process

📊 RAPPORT ATTENDU :

Produis un rapport structuré avec :

1. RÉSUMÉ EXÉCUTIF (score /100, statut production-ready, points clés)

2. ARCHITECTURE
   - Diagramme des composants et leurs interactions
   - Flux de données complet (Cron → Envoi email)

3. ANALYSE PAR COMPOSANT
   Pour chaque composant majeur :
   - Fichier et rôle
   - Quality score (/10)
   - Problèmes identifiés
   - Améliorations suggérées

4. SÉCURITÉ & PERFORMANCE
   - Auth/Authorization
   - Validation inputs
   - Goulots d'étranglement
   - Scalabilité

5. POINTS À AMÉLIORER
   - Classe 1 (Critique/Urgent)
   - Classe 2 (Important)
   - Classe 3 (Moyen)
   - Classe 4 (Optionnel)

6. RECOMMANDATIONS
   - Est-ce production-ready ?
   - Risques de deployment
   - Prochaines étapes prioritaires

🎯 CRITÈRES D'ÉVALUATION (/100) :
- Architecture (/20)
- Code Quality (/15)
- Sécurité (/15)
- Performance (/10)
- Error Handling (/10)
- Tests (/10)
- Documentation (/10)
- Config & Deploy (/10)

Sois minutieux, critique et spécifique (noms de fichiers, numéros de lignes). Propose des solutions concrètes.

Commence par lire la documentation :
- README_NEWSLETTERS.md
- SYSTEME_OPERATIONNEL.md
- GUIDE_DEPLOIEMENT_NEWSLETTERS.md

Puis explore le code en profondeur. Bonne exploration ! 🚀
```

---

```

### Option 4 : Manuel
Suivre les étapes du prompt vous-même avec les outils de recherche de fichiers.

---

*Version courte créée pour usage rapide*