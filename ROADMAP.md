# ROADMAP - Corrections et Ajouts à Implémenter

Ce fichier liste toutes les corrections et améliorations à apporter au projet LLB-v2, classées par ordre de priorité.

---

## 🔴 CRITIQUE - À faire immédiatement (1-2 jours)

### Sécurité

- [x] **Décommenter le check BANNED dans `requireAuth`**
  - Fichier : `server/src/middleware/auth.ts:36`
  - Action : Décommenter les lignes qui vérifient `user.status === "BANNED"`
  - Pourquoi : Les utilisateurs bannis peuvent actuellement accéder aux ressources protégées

- [x] **Remplacer le mot de passe hardcoded dans seed**
  - Fichier : `prisma/seed.ts:7`
  - Action : Remplacer `"Admin123!"` par `process.env.SEED_ADMIN_PASSWORD || "Admin123!"`
  - Pourquoi : Credential en dur dans le code

- [ ] **Retirer 'unsafe-inline' du CSP**
  - Fichier : `server/src/app.ts:66-67`
  - Action : Remplacer `'unsafe-inline'` par des nonces ou hashes
  - Pourquoi : Réduit la protection XSS
  - Statut : Retiré de `script-src`, reste à traiter côté `style-src`

- [x] **Ajouter validation des uploads de fichiers**
  - Fichier : `server/src/routes/uploads.ts`
  - Action : Ajouter limite de taille (5MB), types autorisés (image/jpeg, image/png, image/webp), validation MIME type
  - Pourquoi : Risque d'upload de fichiers malveillants

---

## 🟠 ÉLEVÉ - Fonctionnalités Core (1-2 semaines)

### Business Logic

- [x] **Implémenter la déduction de crédits à la création d'annonce**
  - Fichier : `server/src/routes/ads.ts` (route POST /ads)
  - Action :
    - Vérifier que user.credits >= 1 avant création
    - Déduire 1 crédit à la création
    - Retourner erreur 400 si crédits insuffisants
  - Pourquoi : Système de paiement contournable sinon

- [x] **Implémenter le tracking des clicks**
  - Fichier : `server/src/routes/ads.ts` (route POST /ads/:id/click)
  - Action :
    - Incrémenter `ad.clicks`
    - Mettre à jour `ad.dailyClicks` JSON avec date du jour
    - Recalculer `ad.ctr`
  - Pourquoi : Analytics vide, KPIs incorrects

- [x] **Workflow d'approbation admin pour les annonces**
  - Fichiers : `server/src/routes/admin.ts`, `pages/Admin.tsx`
  - Action :
    - Par défaut, créer les ads en statut PENDING
    - Ajouter notification aux admins
    - Endpoint pour approuver (PUBLISHED) ou rejeter (REJECTED)
    - Notification à l'utilisateur du changement
  - Pourquoi : Modération nécessaire avant publication

- [x] **Génération des factures PDF**
  - Fichier : `server/src/routes/users.ts` (route GET /me/transactions/:id/invoice)
  - Action :
    - Installer PDFKit ou jsPDF
    - Générer PDF avec détails transaction
    - Stocker sur S3 ou local
    - Retourner URL de téléchargement
  - Pourquoi : Obligation légale (facturation)

- [x] **Rendre l'AI Gemini fonctionnel ou le supprimer**
  - Fichier : `services/aiService.ts` ou `server/src/routes/ai.ts`
  - Action :
    - Soit configurer GEMINI_API_KEY dans .env
    - Soit supprimer la feature et utiliser des templates
  - Pourquoi : Actuellement retourne des données hardcodées

---

## 🟡 MOYEN - Tests & Qualité (2-4 semaines)

### Tests

- [ ] **Tests unitaires pour les services**
  - Fichiers à créer dans `tests/unit/`
  - Cible :
    - `services/apiService.ts`
    - `services/aiService.ts`
    - `server/src/services/mailer.ts`
    - `server/src/services/newsletterService.ts`
  - Framework : Vitest
  - Statut : Tests de base ajoutés, couverture a completer

- [ ] **Tests d'intégration pour les routes API**
  - Fichiers à créer dans `tests/integration/`
  - Routes à tester :
    - `/auth/*` (login, register, refresh)
    - `/users/*`
    - `/ads` (CRUD)
    - `/checkout`
  - Framework : Vitest + Supertest
  - Statut : Tests partiels ajoutes (auth, ads, users, checkout)

- [ ] **Tests E2E pour les flows critiques**
  - Fichier : `tests/e2e/user-flows.test.ts`
  - Flows à tester :
    - Inscription → Achat pack → Création annonce
    - Login → Logout
    - Reset password
  - Framework : Playwright ou Cypress
  - Statut : Skeleton Playwright ajoute, flows a completer

- [ ] **Tests de sécurité**
  - Fichier : `tests/security/auth.test.ts`
  - À tester :
    - Accès sans token
    - Token expiré
    - Utilisateur banni
    - Rate limiting
    - CSRF protection
  - Statut : Tests basiques sans token + CSRF

### Code Quality

- [ ] **Activer le mode strict TypeScript**
  - Fichiers : `tsconfig.json`, `server/tsconfig.json`
  - Action : Ajouter `"strict": true`
  - Puis : Corriger les 21 fichiers avec des `any`

- [ ] **Remplacer tous les types `any`**
  - Fichiers concernés (21) :
    - `server/src/routes/auth.ts`
    - `server/src/routes/ads.ts`
    - `server/src/routes/admin.ts`
    - `server/src/routes/newsletters.ts`
    - Et 17 autres fichiers
  - Action : Créer des interfaces/types appropriés

- [x] **Configuration ESLint + Prettier**
  - Fichiers à créer :
    - `.eslintrc.cjs`
    - `.prettierrc`
    - `.eslintignore`
  - Action : Configurer règles partagées frontend/backend

- [x] **Pre-commit hooks avec Husky**
  - Action :
    - Installer Husky
    - Ajouter hook pre-commit pour lint-staged
    - Formatter代码 avant commit

---

## 🟢 FAIBLE - Performance & Scalabilité (1-2 mois)

### Base de Données

- [ ] **Ajouter les index manquants sur Ad**
  - Fichier : `prisma/schema.prisma`
  - Action : Ajouter dans model Ad :
    ```prisma
    @@index([userId, status])
    @@index([country])
    @@index([department])
    @@index([sector])
    ```

- [ ] **Ajouter les index sur Transaction**
  - Action : Ajouter dans model Transaction :
    ```prisma
    @@index([userId])
    @@index([status])
    ```

- [ ] **Index sur NewsletterJob**
  - Action : Ajouter :
    ```prisma
    @@index([configId, scheduledAt])
    ```

- [ ] **Créer une table AdAnalytics séparée**
  - Action : Remplacer le champ JSON `dailyClicks` par une table dédiée
  - Pourquoi : Performance des requêtes analytics

### Frontend Performance

- [x] **Code splitting avec lazy loading**
  - Fichier : `App.tsx`
  - Action : Utiliser `React.lazy()` pour toutes les pages

- [ ] **Optimisation des images**
  - Action :
    - Convertir en WebP
    - Ajouter srcset pour responsive
    - Lazy loading des images

- [ ] **Bundle size analysis**
  - Action : Ajouter `rollup-plugin-visualizer` pour analyser

- [x] **Error Boundary fonctionnel**
  - Fichier : `components/ErrorBoundary.tsx`
  - Action : Intégrer dans App.tsx pour capturer les erreurs

### Backend Performance

- [ ] **Cache layer avec Redis**
  - Action : Mettre en cache les données fréquemment accédées :
    - Packs
    - Promo codes
    - User profiles
    - Newsletter configs

- [ ] **Pagination optimisée**
  - Action : Utiliser curseurs au lieu d'offset pour grandes datasets

- [ ] **Request tracing**
  - Action : Ajouter correlation ID pour tracer les requêtes bout en bout

- [ ] **Audit logging pour actions admin**
  - Action : Créer table AuditLog et logger toutes les actions admins

---


## 📋 Checklist Rapide

### Pour MVP Production (2-4 semaines)
- [ ] Corriger les 4 vulnérabilités critiques
- [x] Implémenter déduction de crédits
- [x] Implémenter tracking clicks
- [x] Implémenter workflow approval
- [x] Générer les factures PDF
- [ ] Ajouter tests critiques (auth, paiement)

### Pour Version 2.0 (2-3 mois)
- [ ] Suite de tests complète
- [ ] TypeScript strict mode
- [ ] Index base de données
- [ ] Cache Redis
- [x] Code splitting
- [ ] Audit logging

---

*Document généré le 21/01/2026*
