# Analyse détaillée du projet LLB-v2 (Business Letter 2.0)

> **Date** : 9 février 2026
> **Périmètre** : Audit complet — architecture, code, sécurité, tests, déploiement, documentation

---

## Table des matières

1. [Synthèse exécutive](#1-synthèse-exécutive)
2. [Objectifs et périmètre fonctionnel](#2-objectifs-et-périmètre-fonctionnel)
3. [Architecture et stack technique](#3-architecture-et-stack-technique)
4. [Sécurité](#4-sécurité)
5. [Qualité du code](#5-qualité-du-code)
6. [Tests et couverture](#6-tests-et-couverture)
7. [Complétude fonctionnelle](#7-complétude-fonctionnelle)
8. [Base de données](#8-base-de-données)
9. [CI/CD et déploiement](#9-cicd-et-déploiement)
10. [Documentation](#10-documentation)
11. [Performance et scalabilité](#11-performance-et-scalabilité)
12. [Risques identifiés](#12-risques-identifiés)
13. [Plan d'action par priorité](#13-plan-daction-par-priorité)
14. [Conclusion](#14-conclusion)

---

## 1. Synthèse exécutive

**LLB-v2** est une plateforme SaaS full-stack destinée à la gestion de publicités locales B2B et à leur diffusion automatisée via des newsletters. Le projet repose sur une architecture monorepo React 19 / Express.js / PostgreSQL avec TypeScript de bout en bout.

### Points forts

- Architecture modulaire bien structurée (frontend et backend séparés)
- Stack technique moderne et cohérente (React 19, Vite 6, Prisma 6, BullMQ)
- Schéma de base de données complet avec 19 modèles et des index pertinents
- Système de newsletters sophistiqué avec rotation intelligente et multi-providers
- Intégration Stripe complète pour le paiement
- Dashboard admin refactoré en 8 modules maintenables
- Documentation technique abondante (40+ fichiers)

### Points critiques à corriger

- **Clés Stripe de test exposées** dans `.env.example` (ligne 102-103)
- **Token de réinitialisation de mot de passe renvoyé dans la réponse HTTP** (`auth.ts:143`)
- **Bypass CSRF** via `ADMIN_IMPORT_TOKEN` sans authentification suffisante
- **Couverture de tests insuffisante** (<20% estimée)
- **Pipeline CI/CD incomplet** (pas de tests backend, pas de déploiement automatisé)
- **`console.log` en production** dans plus de 20 fichiers serveur

**Score global : 70/100** — Fonctionnellement riche, mais pas prêt pour une mise en production sécurisée sans les corrections listées ci-dessous.

---

## 2. Objectifs et périmètre fonctionnel

### 2.1 Objectif principal

Permettre aux annonceurs locaux de créer, gérer et diffuser des publicités ciblées par département via un système automatisé de newsletters B2B.

### 2.2 Fonctionnalités implémentées

| Module | Statut | Remarques |
|--------|--------|-----------|
| Authentification (JWT + cookies) | ✅ Complet | Login, register, logout, refresh, password reset |
| Gestion des annonces (CRUD) | ✅ Complet | Création, édition, suppression, statuts, premium |
| Variantes IA (OpenAI/Gemini) | ✅ Complet | Génération automatique de variantes |
| Système de newsletters | ✅ Complet | Configuration, génération, envoi, tracking |
| Paiement Stripe | ✅ Complet | Checkout, webhooks, crédits, codes promo |
| Dashboard admin | ✅ Complet | 8 modules : Overview, Inventory, Users, Finance, Newsletters, Email Providers, Offers, Moderation |
| Gestion des abonnés | ✅ Complet | Double opt-in, désabonnement, segmentation |
| Fournisseurs d'emails | ✅ Complet | SendGrid, SMTP, SMTP Relay, Webhook, Export |
| Offres affiliées | ✅ Complet | Rotation, ciblage par pays/département |
| Analytics et KPI | ⚠️ Partiel | Clics, CTR, taux d'ouverture — manque export global |
| Import CSV | ✅ Complet | Import d'annonces et d'offres affiliées |

### 2.3 Fonctionnalités manquantes ou incomplètes

1. **Page de gestion des abonnés côté admin** — Pas d'interface pour visualiser et gérer les abonnés au-delà du backend
2. **Centre d'aide / FAQ** — Aucune page d'aide pour les utilisateurs finaux
3. **Historique de facturation utilisateur** — `Settings.tsx` n'affiche pas l'historique complet des paiements
4. **Prévisualisation de newsletter standalone** — Pas de page dédiée à la prévisualisation avant envoi
5. **Notifications en temps réel** — Le `NotificationPanel` existe mais pas de WebSocket/SSE pour du push
6. **Gestion CRUD des packs côté API** — Seul `GET /packs` est implémenté ; les endpoints `POST`, `PATCH`, `DELETE` manquent
7. **Suppression admin d'un utilisateur ou d'une annonce** — Pas d'endpoints `DELETE /admin/users/:id` ni `DELETE /admin/ads/:id`

---

## 3. Architecture et stack technique

### 3.1 Stack

| Couche | Technologie | Version |
|--------|-------------|---------|
| Frontend | React + Vite + TypeScript | 19.2.3 / 6.2.0 / 5.8.2 |
| UI | Tailwind CSS + Headless UI | 3.4.17 |
| State | Zustand (client) + React Query (serveur) | 5.0.3 / 5.90.20 |
| Formulaires | React Hook Form + Zod | 7.71.1 / 4.3.6 |
| Backend | Express.js + TypeScript | 4.21.2 / 5.8.3 |
| ORM | Prisma | 6.19.2 |
| BDD | PostgreSQL | 16 |
| Queue | BullMQ + Redis | 5.58.4 / 7 |
| Paiement | Stripe | 18.5.0 |
| Email | Nodemailer + SendGrid | 6.10.1 |
| Logging | Pino | 9.7.1 |
| Monitoring | Sentry | 9.42.0 |
| Tests | Vitest + Playwright | 3.2.4 / 1.58.0 |

### 3.2 Points positifs

- **Séparation claire** frontend/backend dans un monorepo
- **TypeScript strict** de bout en bout
- **Zustand + React Query** : bonne séparation état client vs état serveur
- **BullMQ** pour le traitement asynchrone des newsletters
- **Prisma** avec typage automatique et migrations
- **Pino** pour le logging structuré avec request IDs

### 3.3 Points à améliorer

1. **Couplage SPA fallback dans `app.ts`** (lignes 159-183) — La liste des routes API est dupliquée manuellement. Utiliser un préfixe `/api` pour toutes les routes résoudrait ce problème.

2. **Double montage des routes analytics** :
   ```
   app.use("/analytics", analyticsRouter);       // ligne 214
   app.use("/api/analytics", analyticsRouter);    // ligne 215
   ```
   Deux chemins pour le même router créent de la confusion.

3. **`AdEditor.tsx` fait 37 Ko** — Ce composant monolithique devrait être découpé en sous-composants (formulaire, prévisualisation, upload, scheduling).

4. **Pas de préfixe `/api` unifié** — Les routes backend sont montées à la racine (`/ads`, `/users`, etc.) ce qui complique le routage avec un reverse proxy et le SPA fallback.

---

## 4. Sécurité

### 4.1 Problèmes critiques

#### 4.1.1 Clés Stripe exposées dans le dépôt
- **Fichier** : `server/.env.example:102-103`
- **Constat** : Les clés `sk_test_51SaILo...` et `whsec_c58Cz...` sont des vraies clés de test Stripe, pas des placeholders.
- **Impact** : Toute personne ayant accès au dépôt peut utiliser ces clés.
- **Action** : Régénérer immédiatement les clés sur le dashboard Stripe. Remplacer par des placeholders génériques (`sk_test_VOTRE_CLE_ICI`).

#### 4.1.2 Token de reset renvoyé dans la réponse HTTP
- **Fichier** : `server/src/routes/auth.ts:143`
  ```typescript
  return res.json({ status: "ok", token: rawToken });
  ```
- **Constat** : Le token brut est retourné directement dans la réponse JSON au lieu d'être envoyé uniquement par email.
- **Impact** : Toute interception de la réponse compromet le compte de l'utilisateur.
- **Action** : Envoyer le token uniquement par email. Retourner seulement `{ status: "ok" }`.

#### 4.1.3 Bypass CSRF via ADMIN_IMPORT_TOKEN
- **Fichier** : `server/src/app.ts:134-146`
  ```typescript
  const isValidAdminToken = config.ADMIN_IMPORT_TOKEN && adminImportToken === config.ADMIN_IMPORT_TOKEN;
  if (isValidAdminToken) {
    return next(); // CSRF ignoré !
  }
  ```
- **Constat** : Un token statique dans un header HTTP suffit à contourner la protection CSRF. Ce token n'est ni rotatif ni lié à une session.
- **Impact** : Si le token fuite, n'importe qui peut importer des données sans protection CSRF.
- **Action** : Exiger `requireAuth` + `requireAdmin` en plus du token, ou supprimer ce mécanisme au profit d'une route admin authentifiée standard.

### 4.2 Problèmes importants

#### 4.2.1 Routes auth exemptées du rate limiting global
- **Fichier** : `server/src/app.ts:113`
  ```typescript
  skip: (req) => req.path.startsWith("/auth/"),
  ```
- **Constat** : Toutes les routes `/auth/*` sont exclues du rate limiter général. Le `loginLimiter` (5 req/15min) couvre `/login` et `/request-reset`, mais `/register` et `/refresh` n'ont pas de rate limiting spécifique.
- **Action** : Ajouter un rate limiter sur `/auth/register` pour empêcher la création massive de comptes.

#### 4.2.2 CSP avec `unsafe-inline` pour les styles
- **Fichier** : `server/src/app.ts:72`
- **Constat** : `'unsafe-inline'` affaiblit la protection CSP contre les injections XSS par styles.
- **Action** : Migrer vers des nonces CSP ou hash-based pour les styles inline.

#### 4.2.3 Absence de validation de longueur maximale
- **Fichier** : `server/src/routes/ads.ts:82-94`
  ```typescript
  title: z.string().min(3),  // Pas de .max()
  body: z.string().min(10),  // Pas de .max()
  ```
- **Constat** : Aucun champ texte n'a de contrainte de longueur maximale dans les schémas Zod.
- **Impact** : Un utilisateur peut soumettre des textes de plusieurs Mo, saturant la base de données.
- **Action** : Ajouter `.max()` sur tous les champs texte (ex: `title: z.string().min(3).max(200)`).

#### 4.2.4 Cookie CSRF `secure: false` en dur
- **Fichier** : `server/src/routes/auth.ts:17-18`
  ```typescript
  secure: false, // Hardcodé !
  ```
- **Constat** : Le cookie CSRF de la route auth est toujours non-secure, même en production.
- **Action** : Utiliser `config.COOKIE_SECURE` comme c'est fait dans le CSRF global de `app.ts`.

### 4.3 Bonnes pratiques constatées

- ✅ Hachage bcrypt (10 rounds) pour les mots de passe
- ✅ JWT avec expiration configurable
- ✅ Helmet.js pour les headers de sécurité
- ✅ Protection CSRF via `csurf` sur les routes non-webhook
- ✅ Sanitisation XSS via middleware `sanitize.ts`
- ✅ Prisma ORM qui prévient les injections SQL
- ✅ Token de reset haché en SHA-256 avant stockage en base
- ✅ Opérations transactionnelles pour les actions critiques (paiement, reset)

---

## 5. Qualité du code

### 5.1 Constats positifs

- **TypeScript strict** activé sur tout le projet
- **Validation Zod** systématique sur les entrées API
- **Error boundaries** React sur les routes frontend
- **Code splitting** avec `React.lazy()`
- **Pattern service/repository** côté backend
- **ESLint + Prettier + Husky** pour la qualité automatisée

### 5.2 Problèmes identifiés

#### 5.2.1 `console.log` / `console.error` en production
- **Étendue** : Plus de 20 fichiers dans `server/src/routes/`
- **Exemples** :
  - `webhooks.ts:25` — `console.log("[Webhook] Metadata:", metadata)`
  - `checkout.ts:140` — Log des détails de session
  - `users.ts:157` — Log des erreurs de facturation
- **Impact** : Fuite d'informations en production, pollution des logs.
- **Action** : Remplacer tous les `console.log/error` par le logger Pino (`req.log` ou un logger importé).

#### 5.2.2 Utilisation de `as any` (54+ occurrences)
- **Exemples** :
  - `admin.ts:80` — Cast en `any` pour contourner le typage
  - `users.ts:133` — `new Stripe(config.STRIPE_SECRET_KEY ?? '') as any`
- **Impact** : Perte de la sécurité de type, bugs potentiels non détectés.
- **Action** : Éliminer progressivement les `as any` en utilisant des types appropriés.

#### 5.2.3 Motifs répétitifs non factorisés
```typescript
// Ce pattern est dupliqué dans presque toutes les routes :
const userId = req.user?.sub;
if (!userId) {
  throw new ApiError(401, "Unauthorized");
}
```
- **Action** : Extraire dans un middleware ou une fonction utilitaire `getUserIdOrThrow(req)`.

#### 5.2.4 Nombres magiques
- `app.ts:109` — `limit: 1000` sans constante nommée
- `app.ts:117` — `limit: 300` sans constante nommée
- Divers hardcoded slots, timeouts, etc.
- **Action** : Extraire dans un fichier de constantes de configuration.

#### 5.2.5 Composants frontend trop volumineux
| Composant | Taille | Action recommandée |
|-----------|--------|-------------------|
| `AdEditor.tsx` | ~37 Ko | Découper en 4-5 sous-composants |
| `TemplateEditor.tsx` | ~16 Ko | Séparer éditeur et prévisualisation |
| `AdminOverview.tsx` | ~15 Ko | Extraire les widgets KPI |

---

## 6. Tests et couverture

### 6.1 Infrastructure de tests

| Type | Outil | Configuré | Écrit |
|------|-------|-----------|-------|
| Unitaires | Vitest | ✅ | ⚠️ Partiel |
| Intégration | Vitest + Supertest | ✅ | ⚠️ Partiel |
| E2E | Playwright | ✅ | ⚠️ Minimal |
| Sécurité | Custom | ✅ | ⚠️ Minimal |
| Performance | K6 | ✅ | ❓ Non vérifié |
| Smoke | Vitest | ✅ | ✅ |

### 6.2 Tests existants

```
tests/
├── unit/
│   ├── apiService.test.tsx
│   ├── aiService.test.tsx
│   ├── linkService.test.ts
│   ├── mailer.test.ts
│   ├── newsletterService.test.ts
│   ├── notificationManager.test.ts
│   └── notificationService.test.ts
├── integration/
│   ├── auth.test.ts
│   ├── users.test.ts
│   ├── ads.test.ts
│   └── checkout.test.ts
├── e2e/
│   └── user-flows.test.ts
├── security/
│   ├── auth.test.ts
│   └── csrf.test.ts
└── smoke.test.tsx
```

### 6.3 Couverture estimée : <20%

### 6.4 Tests manquants critiques

| Zone | Priorité | Justification |
|------|----------|---------------|
| Webhooks Stripe | 🔴 Critique | Risque de perte de revenus si un webhook échoue silencieusement |
| Flux newsletter complet | 🔴 Critique | Cron → sélection → génération → envoi → tracking |
| Failover fournisseur email | 🔴 Critique | Le basculement entre providers doit être vérifié |
| Modération admin | 🟠 Important | Approve/reject et impact sur le statut des annonces |
| Import CSV | 🟠 Important | Données malformées, encodage, doublons |
| Rate limiting | 🟠 Important | Vérifier que les limites sont effectivement appliquées |
| Gestion des crédits | 🟠 Important | Atomicité des transactions credits/annonces |
| Validation des formulaires frontend | 🟡 Moyen | Cas limites Zod côté client |

---

## 7. Complétude fonctionnelle

### 7.1 API — Endpoints manquants

#### Gestion des Packs (admin)
Les packs sont gérés côté frontend admin (`AdminOffers.tsx`) mais l'API ne fournit que `GET /packs`. Il manque :
- `POST /packs` — Créer un pack
- `PATCH /packs/:id` — Modifier un pack
- `DELETE /packs/:id` — Supprimer un pack

#### Actions admin destructives
- `DELETE /admin/users/:id` — Supprimer un utilisateur (actuellement seul ban/unban est possible)
- `DELETE /admin/ads/:id` — Supprimer une annonce en tant qu'admin

#### Checkout
- `GET /checkout/session/:id` — Récupérer les détails d'une session de paiement (utile pour les pages de succès/erreur)

### 7.2 Frontend — Pages manquantes

| Page | Impact | Description |
|------|--------|-------------|
| Gestion des abonnés (admin) | 🟠 | Interface pour voir/gérer/exporter les abonnés |
| Historique de facturation (utilisateur) | 🟠 | Liste complète des factures et reçus |
| Centre d'aide / FAQ | 🟡 | Page d'aide avec guides utilisateur |
| Prévisualisation newsletter | 🟡 | Page standalone de preview avant envoi |
| Page 404 personnalisée | 🟡 | Actuellement renvoi vers `index.html` par le SPA fallback |

### 7.3 Fonctionnalités transverses manquantes

1. **Internationalisation (i18n)** — Un `LanguageSelector` existe dans les composants, mais il n'y a pas de système de traduction implémenté (pas de fichiers de traduction, pas de provider i18n).

2. **Notifications temps réel** — Le composant `NotificationPanel` existe côté frontend, mais aucun mécanisme de push (WebSocket, SSE, ou polling) n'est implémenté côté backend.

3. **Recherche et filtres avancés** — Le listing des annonces supporte des filtres basiques (`status`, `country`, `department`, `sector`) mais pas de recherche textuelle full-text.

4. **Export global des données** — L'export CSV/PDF existe pour les newsletters mais pas pour les annonces, les utilisateurs ou les transactions.

5. **Pagination côté API** — Les endpoints de listing (`GET /ads`, `GET /admin/users`, etc.) ne semblent pas tous implémenter la pagination. Risque de performance avec des volumes importants.

---

## 8. Base de données

### 8.1 Points forts

- **19 modèles** bien structurés avec des relations correctes
- **Index pertinents** sur les champs fréquemment interrogés (status, email, country+department, scheduledAt)
- **Enums** pour les valeurs contraintes (UserRole, AdStatus, ProviderType, etc.)
- **Relations cascadées** appropriées
- **Champs JSON** pour les données flexibles (dailyClicks, preferences, webhookHeaders)

### 8.2 Points à améliorer

#### 8.2.1 Absence de champs d'audit
Aucun modèle ne possède de champs `createdBy` / `updatedBy`. Pour une application B2B avec un panel admin, il est important de tracer qui a effectué quelle modification.

**Modèles concernés** : Ad, Pack, PromoCode, NewsletterConfig, NewsletterTemplate, EmailProvider, AffiliateOffer

#### 8.2.2 Pas de suppression logique (soft delete)
Aucun modèle n'implémente de `deletedAt`. Les suppressions sont physiques, ce qui empêche la récupération de données et complique l'audit.

**Modèles critiques** : User, Ad, Transaction

#### 8.2.3 Transaction — Champs manquants
Le modèle `Transaction` ne stocke pas :
- Le code de réponse du fournisseur de paiement
- L'adresse IP de l'acheteur (pour la conformité fraude)
- Le code promo utilisé (pas de relation vers `PromoCode`)

#### 8.2.4 Pas de contrainte d'unicité sur PackFeature
`PackFeature` n'a pas de contrainte `@@unique([packId, label])`, ce qui permet des doublons de fonctionnalités par pack.

#### 8.2.5 Champ `status` de NewsletterJob non typé
Le champ `status` de `NewsletterJob` est un `String` libre au lieu d'un `enum`, contrairement aux autres modèles qui utilisent des enums Prisma. Cela ouvre la porte à des valeurs incohérentes.

---

## 9. CI/CD et déploiement

### 9.1 Pipeline actuel (GitHub Actions)

```yaml
# .github/workflows/ci.yml
- Checkout → Setup Node 20
- Frontend : npm ci → tests → build
- Backend : npm ci → build
```

### 9.2 Lacunes du pipeline

| Élément | Statut | Impact |
|---------|--------|--------|
| Tests backend | ❌ Absent | Les tests backend ne sont pas exécutés dans la CI |
| Lint | ❌ Absent | ESLint n'est pas exécuté dans la CI |
| Analyse de sécurité | ❌ Absent | Pas d'audit npm, pas de SAST |
| Déploiement automatisé | ❌ Absent | Pas de CD (staging ni production) |
| Tests E2E | ❌ Absent | Playwright non exécuté dans la CI |
| Cache Prisma | ❌ Absent | Pas de cache du client Prisma généré |
| Matrice de versions | ❌ Absent | Un seul runtime testé (Node 20) |
| Variables d'environnement CI | ❌ Absent | Pas de base de données de test provisionnée |

### 9.3 Déploiement

| Élément | Statut | Remarques |
|---------|--------|-----------|
| Dockerfile backend | ✅ | Multi-stage build, Node 20 Alpine |
| Docker Compose staging | ✅ | PostgreSQL + Redis + API |
| PM2 dev/prod | ✅ | Configurations séparées |
| Apache reverse proxy | ✅ | Configuration fournie |
| Scripts start/stop/restart | ✅ | Shell scripts disponibles |
| Docker monitoring | ⚠️ Partiel | Prometheus + Grafana configurés mais non intégrés |
| Healthcheck Docker | ❌ Absent | Pas de `HEALTHCHECK` dans le Dockerfile |
| Sauvegarde BDD | ❌ Absent | Aucune stratégie de backup documentée |
| Kubernetes | ❌ Absent | Pas de manifests K8s |

### 9.4 Améliorations recommandées pour la CI

```yaml
# Proposition de pipeline CI complète
jobs:
  lint:
    - ESLint frontend + backend
    - Prettier check
    - TypeScript compilation check

  test-frontend:
    - Vitest unit + integration
    - Coverage report

  test-backend:
    - Vitest unit + integration
    - Base PostgreSQL de test
    - Coverage report

  test-e2e:
    - Playwright avec navigateurs
    - Screenshots en cas d'échec

  security:
    - npm audit
    - Analyse statique (CodeQL ou Semgrep)

  build:
    - Build frontend + backend
    - Vérification des artefacts

  deploy-staging:
    - Déploiement automatique sur staging (sur merge dans develop)

  deploy-production:
    - Déploiement avec approbation manuelle (sur merge dans main)
```

---

## 10. Documentation

### 10.1 Points forts

- **40+ fichiers** de documentation technique dans `/docs/`
- **API_CONTRACT.md** — Spécification REST détaillée
- **ETAT_PROJET.md** — État d'avancement complet
- **README_NEWSLETTERS.md** — Guide du système de newsletters
- **PLAN_TEST_COMPLET.md** — Stratégie de test documentée
- **AUDIT_RAPPORT.md** — Résultats d'audit de sécurité
- **.env.example** commenté (106 lignes)

### 10.2 Lacunes

| Document manquant | Priorité | Description |
|-------------------|----------|-------------|
| Guide utilisateur final | 🟠 | Documentation pour les annonceurs (comment créer une annonce, acheter des crédits, etc.) |
| Guide d'onboarding développeur | 🟠 | Setup de l'environnement de développement pas-à-pas |
| Architecture Decision Records (ADR) | 🟡 | Justification des choix techniques |
| Diagramme ER de la base de données | 🟡 | Schéma visuel des relations entre modèles |
| Runbook opérationnel | 🟡 | Procédures en cas d'incident (restart, rollback, etc.) |
| CHANGELOG.md | 🟡 | Historique des versions et changements |
| CONTRIBUTING.md | 🟡 | Guide de contribution au projet |
| Diagramme d'architecture | 🟡 | Schéma C4 ou similaire montrant les composants |

---

## 11. Performance et scalabilité

### 11.1 Bonnes pratiques en place

- ✅ **Code splitting** React avec `React.lazy()` et Suspense
- ✅ **React Query** avec cache de 5 minutes par défaut
- ✅ **Compression gzip** via le middleware `compression`
- ✅ **BullMQ** pour le traitement asynchrone des newsletters (ne bloque pas le thread principal)
- ✅ **Index PostgreSQL** sur les champs fréquemment interrogés
- ✅ **Redis** pour le caching via `cacheService.ts`

### 11.2 Points de vigilance

1. **Pas de pagination systématique** — Les endpoints de listing pourraient retourner des milliers d'enregistrements sans limite.

2. **`dailyClicks` en JSON** — Le champ `dailyClicks` de la table `Ad` stocke un tableau JSON qui croît indéfiniment. Pas de mécanisme de rotation/nettoyage.

3. **Pas de CDN configuré** — Les assets statiques sont servis directement par Express/Apache sans CDN.

4. **Rate limiter général à 1000 req/15min** — Ce seuil est élevé. Combiné à l'exemption des routes auth, cela laisse une surface d'attaque.

5. **Pas de connection pooling explicite** — Prisma gère le pool en interne, mais aucune configuration de pool visible (max connections, timeout).

6. **Requêtes N+1 potentielles** — Certaines routes chargent des relations sans `include` explicite, ce qui peut générer des requêtes N+1.

---

## 12. Risques identifiés

### 12.1 Matrice des risques

| # | Risque | Probabilité | Impact | Priorité |
|---|--------|-------------|--------|----------|
| R1 | Exploitation des clés Stripe exposées | Élevée | Critique | 🔴 Immédiat |
| R2 | Compromission de compte via token reset dans la réponse | Moyenne | Critique | 🔴 Immédiat |
| R3 | Bypass CSRF pour l'import CSV | Moyenne | Élevé | 🔴 Immédiat |
| R4 | Perte de revenus par webhook Stripe non testé | Moyenne | Critique | 🔴 Court terme |
| R5 | Crash newsletter silencieux (pas de monitoring actif) | Moyenne | Élevé | 🟠 Court terme |
| R6 | Saturation BDD par champs sans max length | Faible | Moyen | 🟠 Court terme |
| R7 | Création massive de comptes (pas de rate limit sur register) | Faible | Moyen | 🟠 Court terme |
| R8 | Régression non détectée (couverture tests <20%) | Élevée | Moyen | 🟠 Moyen terme |
| R9 | Dette technique croissante (54+ `as any`, console.log) | Élevée | Faible | 🟡 Moyen terme |
| R10 | Perte de données (pas de backup documenté) | Faible | Critique | 🟡 Moyen terme |

### 12.2 Risques métier

1. **Conformité RGPD** — Le système collecte des emails, des adresses IP (consentIP), des préférences. Il manque :
   - Une politique de confidentialité accessible
   - Un mécanisme d'export des données personnelles (droit d'accès)
   - Un mécanisme de suppression complète (droit à l'oubli)
   - Un DPO ou responsable RGPD identifié

2. **Dépendance à un fournisseur email unique** — Bien que le système supporte plusieurs providers, le failover automatique n'est pas testé. Si le provider principal tombe, les newsletters ne partent pas.

3. **Scalabilité du modèle de crédits** — Le prix d'un crédit est fixe (1 annonce = 1 crédit). Il n'y a pas de mécanisme de tarification dynamique par département ou par période.

---

## 13. Plan d'action par priorité

### 🔴 Phase 1 — Corrections critiques (immédiat)

| # | Action | Fichier(s) | Effort |
|---|--------|-----------|--------|
| 1 | Régénérer les clés Stripe et remplacer par des placeholders dans `.env.example` | `server/.env.example` | 15 min |
| 2 | Supprimer le renvoi du token reset dans la réponse HTTP | `server/src/routes/auth.ts:143` | 15 min |
| 3 | Corriger le bypass CSRF : exiger `requireAuth` + `requireAdmin` sur l'import | `server/src/app.ts:134-146` | 30 min |
| 4 | Remplacer tous les `console.log/error` par Pino | `server/src/routes/*.ts` | 2h |
| 5 | Corriger le cookie CSRF `secure: false` hardcodé | `server/src/routes/auth.ts:17-18` | 5 min |

### 🟠 Phase 2 — Avant mise en production (1-2 semaines)

| # | Action | Effort |
|---|--------|--------|
| 6 | Ajouter `.max()` sur tous les schémas Zod | 2h |
| 7 | Écrire les tests des webhooks Stripe | 4h |
| 8 | Écrire les tests du flux newsletter complet | 4h |
| 9 | Implémenter les endpoints CRUD pour les packs | 2h |
| 10 | Ajouter un rate limiter sur `/auth/register` | 30 min |
| 11 | Ajouter les tests backend dans la CI (`ci.yml`) | 1h |
| 12 | Ajouter ESLint dans la CI | 30 min |
| 13 | Ajouter `npm audit` dans la CI | 30 min |
| 14 | Ajouter un `HEALTHCHECK` dans le Dockerfile | 15 min |
| 15 | Créer un enum pour `NewsletterJob.status` au lieu d'un String libre | 1h |
| 16 | Éliminer les 54+ occurrences de `as any` | 3h |

### 🟡 Phase 3 — Amélioration continue (3-4 semaines)

| # | Action | Effort |
|---|--------|--------|
| 17 | Découper `AdEditor.tsx` en sous-composants | 4h |
| 18 | Unifier les routes sous un préfixe `/api` | 4h |
| 19 | Implémenter la pagination sur tous les endpoints de listing | 3h |
| 20 | Ajouter les champs d'audit (`createdBy`, `updatedBy`) | 3h |
| 21 | Implémenter le soft delete sur User, Ad, Transaction | 2h |
| 22 | Documenter la stratégie de backup de la BDD | 2h |
| 23 | Créer un guide d'onboarding développeur | 2h |
| 24 | Ajouter un diagramme ER de la base de données | 1h |
| 25 | Implémenter la conformité RGPD (export/suppression données) | 8h |
| 26 | Monter la couverture de tests à 60%+ | 16h |
| 27 | Configurer le déploiement automatisé (CD) | 8h |
| 28 | Factoriser le pattern `getUserIdOrThrow` | 1h |
| 29 | Nettoyer le double montage `/analytics` et `/api/analytics` | 30 min |
| 30 | Implémenter le système i18n (fichiers de traduction) | 8h |

---

## 14. Conclusion

**LLB-v2** est un projet fonctionnellement riche et techniquement bien architecturé. La stack est moderne, le schéma de données est complet, et les fonctionnalités métier couvrent l'ensemble du cycle de vie de la publicité locale (création → modération → diffusion → tracking → paiement).

**Cependant, le projet n'est pas prêt pour une mise en production sécurisée** dans son état actuel. Les trois problèmes bloquants sont :

1. **Les clés Stripe exposées** dans le dépôt — à corriger immédiatement
2. **Le token de reset renvoyé en clair** — vulnérabilité d'authentification
3. **La couverture de tests insuffisante** — en particulier sur les flux de paiement

Avec les corrections de la Phase 1 (environ 1 jour de travail) et de la Phase 2 (1-2 semaines), le projet atteindra un niveau de qualité suffisant pour une mise en production. La Phase 3 consolidera la maintenabilité et la scalabilité à long terme.

**Score actuel : 70/100**
**Score projeté après Phase 1+2 : 88/100**
**Score projeté après Phase 3 : 95/100**
