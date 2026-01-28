# Rapport d'exploration — Système de newsletters LLB-v2

## 1. Résumé exécutif

**Score global : 63/100** — **Statut : Partiellement production-ready** (flux technique en place, mais manque d’éléments critiques pour l’envoi réel, l’isolation par département et le scheduling précis).【F:server/src/jobs/newsletterScheduler.ts†L1-L323】【F:server/src/services/newsletterService.ts†L1-L75】【F:prisma/schema.prisma†L128-L193】

**Points clés :**

- **Flux technique complet présent** (cron → génération → queue → worker → SMTP) avec logs et gestion de statut de job.【F:server/src/jobs/cron.ts†L1-L40】【F:server/src/jobs/newsletterScheduler.ts†L1-L323】【F:server/src/queues/newsletterQueue.ts†L1-L51】【F:server/src/services/newsletterService.ts†L1-L75】
- **Logique métier de remplissage (Premium → Standard → Affiliations)** bien définie et plafonnée à 10 slots/département, avec rotation des affiliations basée sur priorité + rotationEnabled + servedCount + lastServedAt.【F:server/src/jobs/newsletterScheduler.ts†L118-L323】
- **Gros points d’alerte** : envoi limité à `NEWSLETTER_TEST_RECIPIENTS` (pas de base d’abonnés), items stockés sans département (mélange multi-départements dans un job), et scheduling approximatif (cron en `setInterval`, timezone non appliquée).【F:server/src/services/newsletterService.ts†L51-L75】【F:server/src/jobs/newsletterScheduler.ts†L118-L323】【F:server/src/jobs/cron.ts†L1-L40】【F:prisma/schema.prisma†L128-L193】

---

## 2. Architecture

### 2.1 Diagramme des composants et interactions

```
[Express app]
  ├─ startNewsletterCron() (cron.ts)
  │    └─ generatePendingNewsletters() (newsletterScheduler.ts)
  │         ├─ NewsletterConfig (DB)
  │         ├─ NewsletterJob + NewsletterItem (DB)
  │         └─ Queue add (BullMQ)
  ├─ Queue Worker (newsletterQueue.ts)
  │    └─ sendNewsletterEmail() (newsletterService.ts)
  │         └─ SMTP via mailer
  └─ Routes admin/newsletters/affiliates (Express)
```

【F:server/src/index.ts†L1-L43】【F:server/src/jobs/cron.ts†L1-L40】【F:server/src/jobs/newsletterScheduler.ts†L1-L323】【F:server/src/queues/newsletterQueue.ts†L1-L51】【F:server/src/services/newsletterService.ts†L1-L75】

### 2.2 Flux de données complet (Cron → Envoi email)

1. **Cron hourly** : `startNewsletterCron()` appelle `generatePendingNewsletters()` immédiatement puis chaque heure via `setInterval`.【F:server/src/jobs/cron.ts†L1-L40】
2. **Scheduler** : récupère `NewsletterConfig` actives, calcule si un `NewsletterJob` existe déjà pour la fenêtre temporelle, puis crée un job `PENDING`.【F:server/src/jobs/newsletterScheduler.ts†L1-L179】【F:prisma/schema.prisma†L128-L155】
3. **Remplissage** : pour chaque département français, sélectionne Premium → Standard → Affiliations jusqu’à 10 slots et crée des `NewsletterItem`.【F:server/src/jobs/newsletterScheduler.ts†L118-L323】
4. **Queue** : si `REDIS_URL` défini, ajout du job BullMQ `send-newsletter`.【F:server/src/jobs/newsletterScheduler.ts†L37-L49】
5. **Worker BullMQ** : récupère le job, passe le statut à `SENDING`, appelle `sendNewsletterEmail()`, puis passe à `SENT` avec `sentAt`. En cas d’échec : `FAILED`.【F:server/src/queues/newsletterQueue.ts†L22-L49】
6. **SMTP** : `sendNewsletterEmail()` construit le HTML et envoie aux destinataires configurés dans `NEWSLETTER_TEST_RECIPIENTS`.【F:server/src/services/newsletterService.ts†L21-L75】

---

## 3. Analyse par composant

### 3.1 Entrypoint & App

- **Fichiers** : `server/src/index.ts`, `server/src/app.ts`.
- **Rôle** : bootstrap Express, connexion Prisma, démarrage worker BullMQ et cron newsletters, configuration middleware sécurité/logs/routes.【F:server/src/index.ts†L1-L43】【F:server/src/app.ts†L1-L140】
- **Score qualité** : **7/10**
- **Problèmes** :
  - Le cron est un simple `setInterval` (pas de timezone explicite).【F:server/src/jobs/cron.ts†L1-L40】
- **Améliorations** : utiliser un scheduler type `node-cron` + timezone, et tracer l’état du cron.

### 3.2 Cron + Scheduler

- **Fichiers** : `server/src/jobs/cron.ts`, `server/src/jobs/newsletterScheduler.ts`.
- **Rôle** : détecter les configs actives, créer jobs, remplir items, pousser en queue BullMQ.【F:server/src/jobs/cron.ts†L1-L40】【F:server/src/jobs/newsletterScheduler.ts†L1-L323】
- **Score qualité** : **6/10**
- **Problèmes** :
  - `scheduledAt` = `new Date()` au moment de création, pas la date calculée par `frequency/day/time` (écart de traçabilité).【F:server/src/jobs/newsletterScheduler.ts†L118-L151】
  - Pas de champ `department` dans `NewsletterItem` → mélange des items multi-départements dans un même job, impossible de filtrer l’email par zone.【F:server/src/jobs/newsletterScheduler.ts†L118-L323】【F:prisma/schema.prisma†L152-L163】
  - `selectAffiliateOffers` du scheduler **dupliqué** par rapport à `routes/newsletters.ts` (risque de divergence).【F:server/src/jobs/newsletterScheduler.ts†L248-L323】【F:server/src/routes/newsletters.ts†L25-L92】
- **Améliorations** :
  - Ajouter `departmentCode` aux `NewsletterItem`.
  - Stocker la vraie `scheduledAt` (date prévue).
  - Centraliser la logique de sélection d’affiliations dans un service unique.

### 3.3 Queue & Worker BullMQ

- **Fichier** : `server/src/queues/newsletterQueue.ts`.
- **Rôle** : queue `newsletter-dispatch`, worker qui envoie les emails et met à jour le statut.【F:server/src/queues/newsletterQueue.ts†L1-L51】
- **Score qualité** : **6.5/10**
- **Problèmes** :
  - Le scheduler ajoute `send-newsletter`, tandis que la route `/newsletters/send` ajoute `dispatch` (noms de jobs incohérents). Le worker traite tout de même, mais la métrique de job name sera confuse.【F:server/src/jobs/newsletterScheduler.ts†L37-L49】【F:server/src/routes/newsletters.ts†L240-L262】
  - Absence de logs détaillés en cas d’échec (on met juste `FAILED`).【F:server/src/queues/newsletterQueue.ts†L40-L49】
- **Améliorations** : harmoniser le job name + logger d’erreur + retry/backoff explicite.

### 3.4 Service Newsletter (HTML + SMTP)

- **Fichier** : `server/src/services/newsletterService.ts`.
- **Rôle** : générer HTML et envoyer via `sendMail` aux destinataires configurés.【F:server/src/services/newsletterService.ts†L1-L75】
- **Score qualité** : **5/10**
- **Problèmes** :
  - Envoi **uniquement** vers `NEWSLETTER_TEST_RECIPIENTS` (pas de gestion d’abonnés).【F:server/src/services/newsletterService.ts†L51-L75】
  - Pas de tracking, pas de personnalisation, pas de gestion bounce/complaint.
- **Améliorations** : ajouter une table d’abonnés, segmentation par département, et un provider d’email transactionnel avec suivi.

### 3.5 Routes newsletters

- **Fichier** : `server/src/routes/newsletters.ts`.
- **Rôle** : preview, preview HTML, envoi manuel, listage jobs/configs.【F:server/src/routes/newsletters.ts†L1-L284】
- **Score qualité** : **7/10**
- **Problèmes** :
  - Logique de sélection Affiliations dupliquée (voir scheduler).【F:server/src/routes/newsletters.ts†L25-L92】
  - `department` est stocké en string CSV dans `Ad`, filtré par `contains` (potentiel faux positif sur codes).【F:server/src/routes/newsletters.ts†L88-L152】【F:prisma/schema.prisma†L43-L68】
- **Améliorations** : normaliser `department` (table relationnelle) ou stocker en array JSON.

### 3.6 Routes Affiliations

- **Fichier** : `server/src/routes/affiliates.ts`.
- **Rôle** : CRUD + import CSV pour affiliates.【F:server/src/routes/affiliates.ts†L1-L206】
- **Score qualité** : **7.5/10**
- **Problèmes** :
  - GET `/affiliates` sans auth (exposition des offres).【F:server/src/routes/affiliates.ts†L22-L29】
  - CSV import en mémoire (5MB) sans contrôle transactionnel.
- **Améliorations** : protection par admin et import en batch transactionnel.

### 3.7 Admin Fill-rate / Inventory

- **Fichier** : `server/src/routes/admin.ts`.
- **Rôle** : KPI remplissage + inventaire par département.【F:server/src/routes/admin.ts†L88-L339】
- **Score qualité** : **6/10**
- **Problèmes** :
  - `department` stocké en string → `includes` fragile sur codes (risque de faux match).【F:server/src/routes/admin.ts†L128-L184】【F:prisma/schema.prisma†L43-L68】
- **Améliorations** : normaliser `department` en array ou table join.

### 3.8 Frontend (Admin & Affiliations)

- **Fichiers** : `pages/Admin.tsx`, `pages/CreateAffiliate.tsx`, `components/AdEditor.tsx`.
- **Rôle** : dashboard admin, création/édition d’affiliations, éditeur d’annonce partagé.【F:pages/Admin.tsx†L1-L240】【F:pages/CreateAffiliate.tsx†L1-L91】【F:components/AdEditor.tsx†L1-L200】
- **Score qualité** : **7/10**
- **Problèmes** :
  - Les départements sont basés sur une liste statique mockée dans `AdEditor` (non synchronisée avec backend).【F:components/AdEditor.tsx†L24-L35】
- **Améliorations** : exposer l’API des départements depuis le backend.

### 3.9 Base de données (Prisma)

- **Fichier** : `prisma/schema.prisma`.
- **Rôle** : modèles NewsletterConfig/Job/Item, Ad, AffiliateOffer.【F:prisma/schema.prisma†L128-L193】
- **Score qualité** : **6/10**
- **Problèmes** :
  - `NewsletterItem` n’a pas de champ `department`, ce qui empêche la segmentation réelle des newsletters par zone.【F:prisma/schema.prisma†L152-L163】
  - `NewsletterJob.status` est un string libre (pas d’enum) → risque d’incohérence.【F:prisma/schema.prisma†L141-L149】
- **Améliorations** : ajouter `departmentCode` et créer un enum `NewsletterStatus`.

---

## 4. Sécurité & Performance

### 4.1 Auth / Authorization

- La majorité des endpoints critiques (newsletters, admin, affiliates CRUD) sont protégés par `requireAuth + requireAdmin` ; **mais** le GET `/affiliates` est public. Risque de leakage (offers, URLs, priorités).【F:server/src/routes/affiliates.ts†L22-L29】

### 4.2 Validation d’input

- **Zod** est utilisé pour les payloads newsletters/affiliates. Bon point. Toutefois, validation des départements “All” vs codes réels est partielle (codes pas strictement validés).【F:server/src/routes/newsletters.ts†L94-L157】【F:server/src/routes/affiliates.ts†L10-L50】

### 4.3 Bottlenecks

- **Scheduler** : boucle par 96 départements → pour chaque département, requêtes Prisma (`findMany` + `create` en boucle). Non batché, risque de lenteur en prod.【F:server/src/jobs/newsletterScheduler.ts†L118-L323】
- **BullMQ** : pas de retry/backoff configuré, et en cas d’échec pas de détail loggé.【F:server/src/queues/newsletterQueue.ts†L22-L49】

### 4.4 Scalabilité

- Le job unique mélange toutes les zones : difficulté à scaler par département (sharding).【F:server/src/jobs/newsletterScheduler.ts†L118-L323】【F:prisma/schema.prisma†L152-L163】

---

## 5. Points à améliorer

### Classe 1 — Critique / Urgent

- Ajouter une **table d’abonnés** + segmentation département/pays (actuellement envoi sur emails de test).【F:server/src/services/newsletterService.ts†L51-L75】
- Ajouter `departmentCode` sur `NewsletterItem` ou créer un `NewsletterJob` par département pour éviter les items mélangés.【F:server/src/jobs/newsletterScheduler.ts†L118-L323】【F:prisma/schema.prisma†L152-L163】

### Classe 2 — Important

- Fiabiliser le scheduling (timezone, `scheduledAt` cohérent).【F:server/src/jobs/cron.ts†L1-L40】【F:server/src/jobs/newsletterScheduler.ts†L118-L179】
- Unifier la logique de sélection d’affiliations (éviter duplication).【F:server/src/jobs/newsletterScheduler.ts†L248-L323】【F:server/src/routes/newsletters.ts†L25-L92】

### Classe 3 — Moyen

- Normaliser la gestion des départements (array ou table relationnelle) pour éviter `contains`/`includes` fragiles.【F:server/src/jobs/newsletterScheduler.ts†L166-L219】【F:server/src/routes/admin.ts†L128-L184】【F:prisma/schema.prisma†L43-L68】

### Classe 4 — Optionnel

- Ajouter logging structuré dans le worker sur les erreurs SMTP / BullMQ.【F:server/src/queues/newsletterQueue.ts†L22-L49】

---

## 6. Recommandations

### Production-ready ?

**Partiellement** : le pipeline technique est complet, mais la fonctionnalité clé (envoi à de vrais abonnés, segmentation par département, scheduling fiable) manque encore. Les points critiques doivent être traités avant un déploiement final. 【F:server/src/jobs/newsletterScheduler.ts†L118-L323】【F:server/src/services/newsletterService.ts†L51-L75】

### Risques de déploiement

- Newsletters envoyées uniquement aux destinataires de test (erreur métier).【F:server/src/services/newsletterService.ts†L51-L75】
- Mauvaise segmentation par département (items mélangés).【F:server/src/jobs/newsletterScheduler.ts†L118-L323】【F:prisma/schema.prisma†L152-L163】
- Scheduling approximatif (cron en intervalle).【F:server/src/jobs/cron.ts†L1-L40】

### Prochaines étapes prioritaires

1. Implémenter table `NewsletterSubscriber` et segmentation réelle.
2. Ajouter `departmentCode` dans `NewsletterItem` ou générer un job par département.
3. Remplacer `setInterval` par un cron/timezone et stocker la vraie `scheduledAt`.
4. Unifier la sélection d’affiliations dans un service partagé.

---

## 7. Grille d’évaluation (/100)

- Architecture : **14/20**【F:server/src/jobs/cron.ts†L1-L40】【F:server/src/jobs/newsletterScheduler.ts†L1-L323】
- Code Quality : **10/15**【F:server/src/routes/newsletters.ts†L1-L284】【F:server/src/routes/affiliates.ts†L1-L206】
- Sécurité : **9/15**【F:server/src/routes/affiliates.ts†L22-L29】
- Performance : **6/10**【F:server/src/jobs/newsletterScheduler.ts†L118-L323】
- Error Handling : **6/10**【F:server/src/queues/newsletterQueue.ts†L22-L49】
- Tests : **4/10** (présence d’un script de test, mais pas de suite automatisée)【F:README_NEWSLETTERS.md†L86-L107】
- Documentation : **8/10**【F:README_NEWSLETTERS.md†L1-L214】【F:GUIDE_DEPLOIEMENT_NEWSLETTERS.md†L1-L178】
- Config & Deploy : **6/10**【F:GUIDE_DEPLOIEMENT_NEWSLETTERS.md†L1-L178】

**Total : 63/100**
