# 🤖 PROMPT - EXPLORATION SYSTÈME DE NEWSLETTERS PAR IA

**Rôle** : Tu es un Expert en Architecture Logicielle spécialisé dans les systèmes Node.js/TypeScript
**Mission** : Explorer et analyser le système automatique de newsletters du projet LLB-v2
**Date** : 27 Janvier 2026

---

## 🎯 OBJECTIF DE TA MISSION

Tu dois explorer **en profondeur** le système de newsletters automatiques du projet LLB-v2 et produire un rapport d'analyse complet. Ton objectif est de :

1. **Comprendre** l'architecture complète du système
2. **Identifier** tous les composants et leurs interactions
3. **Analyser** la qualité du code et les patterns utilisés
4. **Détecter** les problèmes potentiels, bugs ou améliorations possibles
5. **Vérifier** que le système est production-ready
6. **Proposer** des optimisations si nécessaire

---

## 📂 CONTEXTE DU PROJET

### Projet : LLB-v2 (Business Letter 2.0)
- **Tech Stack** : Node.js + TypeScript + Express + Prisma + PostgreSQL
- **Frontend** : React + TypeScript + Tailwind CSS
- **Queue System** : BullMQ + Redis
- **Email** : Nodemailer + SMTP (Mailgun/SendGrid/Brevo)
- **Location** : `/var/www/html/LLB-v2`

### Système de Newsletters
Le système envoie **automatiquement** des newsletters hebdomadaires/mensuelles avec :
- 10 annonces par newsletter (max)
- Annonces clients (priorité)
- Affiliations admin (remplissage)
- 1 newsletter par département français (96 départements)

---

## 🔍 TÂCHES D'EXPLORATION

### ÉTAPE 1 : Cartographier l'Architecture

Explore ces fichiers et comprends leurs rôles :

#### Backend Core
```
server/src/index.ts                    # Point d'entrée
server/src/app.ts                      # Configuration Express
server/src/jobs/cron.ts                # ⭐ Gestionnaire CRON
server/src/jobs/newsletterScheduler.ts # ⭐ Logique de génération
server/src/queues/newsletterQueue.ts   # Queue BullMQ
server/src/services/newsletterService.ts # Génération HTML + Envoi
server/src/routes/newsletters.ts       # API Routes
server/src/routes/affiliates.ts        # CRUD Affiliations
server/src/routes/admin.ts             # API Admin (/fill-rate)
server/src/logger.ts                   # Logging (Pino)
```

#### Frontend
```
pages/Admin.tsx                        # Dashboard Admin
pages/CreateAffiliate.tsx              # Création affiliation
components/AdEditor.tsx                # Composant partagé
```

#### Database
```
prisma/schema.prisma                   # Modèles de données
```

---

### ÉTAPE 2 : Analyser le Flux de Données

Trace le chemin complet d'une newsletter :

1. **Déclenchement** : Comment le cron déclenche-t-il la génération ?
2. **Scheduler** : Comment `newsletterScheduler.ts` crée-t-il les jobs ?
3. **Queue** : Comment BullMQ gère-t-il les jobs ?
4. **Worker** : Comment le worker traite-t-il les jobs ?
5. **Envoi** : Comment les emails sont-ils envoyés ?

Pour chaque étape, identifie :
- Le fichier responsable
- La fonction clé
- Les dépendances
- Les points de failure potentiels

---

### ÉTAPE 3 : Vérifier la Configuration

Explore et analyse :

#### Variables d'Environnement
```bash
server/.env.example                    # Template de configuration
```

**Vérifie** :
- Quelles variables sont **obligatoires** ?
- Quelles variables sont **optionnelles** ?
- Quelles valeurs par défaut sont utilisées ?
- Y a-t-il des variables manquantes ou mal documentées ?

#### Configuration Redis
- Comment `REDIS_URL` est-il utilisé ?
- Que se passe-t-il si Redis n'est pas configuré ?
- Y a-t-il un fallback ?

#### Configuration SMTP
- Quels providers SMTP sont supportés ?
- Comment l'authentification est-elle gérée ?
- Y a-t-il une gestion des erreurs d'envoi ?

---

### ÉTAPE 4 : Analyser les Modèles de Données

Via `prisma/schema.prisma`, analyse :

#### Modèles Impliqués
```prisma
NewsletterConfig   # Configuration d'envoi (fréquence, jour, heure)
NewsletterJob      # Job d'envoi (status: PENDING → SENDING → SENT)
NewsletterItem     # Items d'une newsletter (CLIENT ou AFFILIATE)
Ad                 # Annonces clients
AffiliateOffer     # Offres d'affiliation (remplissage)
```

**Pour chaque modèle**, identifie :
- Champs clés
- Relations
- Indexes
- Contraintes
- Champs manquants ou problématiques

---

### ÉTAPE 5 : Analyser la Logique Métier

#### Remplissage des Newsletters

Explore `newsletterScheduler.ts` et comprends :

1. **Comment les départements sont-ils gérés ?**
   - Y a-t-il les 96 départements français ?
   - Comment sont-ils définis ?

2. **Comment les annonces sont-elles sélectionnées ?**
   - Quelle est la priorité des Premium Ads ?
   - Quelle est la priorité des Standard Ads ?
   - Comment les affiliations comblent-elles les slots restants ?

3. **Algorithme de sélection des affiliations**
   - Comment fonctionne la priorité (1-10) ?
   - Comment la rotation fonctionne-t-elle ?
   - Comment `lastServedAt` et `servedCount` sont-ils utilisés ?

4. **Validation**
   - Y a-t-il une validation des données ?
   - Que se passe-t-il si aucune annonce n'est disponible ?
   - Y a-t-il des logs pour debugging ?

---

### ÉTAPE 6 : Analyser les API Routes

Explore toutes les routes liées aux newsletters :

#### `/newsletters`
```typescript
GET  /newsletters/configs          # Liste des configs
GET  /newsletters/preview          # Preview JSON
GET  /newsletters/preview-html     # Preview HTML
POST /newsletters/generate         # Génération manuelle
```

#### `/affiliates`
```typescript
GET    /affiliates                 # Liste des affiliations
GET    /affiliates/:id             # Détail d'une affiliation
POST   /affiliates                 # Créer une affiliation
PATCH  /affiliates/:id             # Modifier une affiliation
DELETE /affiliates/:id             # Supprimer une affiliation
```

#### `/admin`
```typescript
GET /admin/fill-rate               # Taux de remplissage par département
```

**Pour chaque route**, identifie :
- Middleware d'authentification
- Validation des inputs (Zod)
- Gestion des erreurs
- Format de réponse

---

### ÉTAPE 7 : Analyser le Frontend

Explore l'interface d'administration :

#### Dashboard Admin (`pages/Admin.tsx`)

**Onglets liés aux newsletters** :
- `inventory` : Taux de remplissage par département
- `newsletters` : Config + Affiliations + Preview

**Pour chaque onglet**, analyse :
- Comment les données sont-elles chargées ?
- Comment les actions sont-elles dispatchées ?
- Y a-t-il une gestion des erreurs ?
- L'UX est-elle intuitive ?

#### Création d'Affiliation (`pages/CreateAffiliate.tsx`)

Analyse :
- Comment le formulaire est-il structuré ?
- Comment la sélection multizone fonctionne-t-elle ?
- Comment les données sont-elles sauvegardées ?

---

### ÉTAPE 8 : Vérifier les Tests

Recherche et analyse les tests existants :

```bash
tests/unit/newsletterService.test.ts
server/scripts/test-newsletter-generation.cjs
```

**Questions** :
- Y a-t-il des tests unitaires ?
- Y a-t-il des tests d'intégration ?
- Les tests couvrent-ils les cas limites ?
- Y a-t-il des tests de charge ?

---

### ÉTAPE 9 : Analyser la Gestion des Erreurs

Explore comment les erreurs sont gérées :

#### Dans le Scheduler
```typescript
newsletterScheduler.ts
```

- Que se passe-t-il si la DB est down ?
- Que se passe-t-il si Redis est down ?
- Y a-t-il des retries ?
- Y a-t-il des alertes ?

#### Dans le Worker
```typescript
newsletterQueue.ts
```

- Comment les erreurs d'envoi SMTP sont-elles gérées ?
- Y a-t-il un système de retry ?
- Comment les jobs échoués sont-ils marqués ?

#### Dans les Routes
```typescript
routes/newsletters.ts
routes/affiliates.ts
```

- Les erreurs sont-elles retournées proprement ?
- Y a-t-il une validation des inputs ?
- Les codes HTTP sont-ils corrects ?

---

### ÉTAPE 10 : Analyser les Logs et Monitoring

Explore le système de logging :

#### Logger (`server/src/logger.ts`)
- Quel library est utilisé (Pino) ?
- Quel niveau de log est configuré ?
- Y a-t-il des logs structurés ?

#### Logs dans le Code
- Cherche tous les `logger.info`, `logger.error`, etc.
- Les messages sont-ils clairs ?
- Y a-t-il assez de context dans les logs ?

#### Monitoring
- Y a-t-il un système de monitoring (Sentry) ?
- Y a-t-il des alertes configurées ?
- Comment les jobs en échec sont-ils surveillés ?

---

### ÉTAPE 11 : Vérifier la Sécurité

Analyse les aspects sécurité :

#### Authentification
- Les routes sont-elles protégées ?
- Y a-t-il une vérification des rôles (admin) ?
- Les tokens JWT sont-ils validés ?

#### Validation des Inputs
- Les données utilisateur sont-elles validées (Zod) ?
- Y a-t-il une protection contre les injections SQL ?
- Les emails sont-ils sanitizés ?

#### Rate Limiting
- Y a-t-il du rate limiting sur les routes ?
- Les endpoints de création sont-ils protégés ?

---

### ÉTAPE 12 : Analyser les Performance

Identifie les goulots d'étranglement potentiels :

#### Requêtes Database
- Y a-t-il des requêtes N+1 ?
- Les indexes sont-ils corrects ?
- Y a-t-il du pagination ?

#### Queue Performance
- Comment BullMQ gère-t-il les jobs ?
- Y a-t-il une limite de concurrence ?
- Y a-t-il un système de priorité ?

#### Email Sending
- Y a-t-il une limitation du nombre d'emails ?
- Comment les emails en masse sont-ils gérés ?
- Y a-t-il un batching ?

---

## 🎨 FORMAT DU RAPPORT ATTENDU

Ton rapport doit suivre cette structure :

### 1. RÉSUMÉ EXÉCUTIF
- Score global du système (/100)
- Statut : Production Ready / Besoins Améliorations / Critique
- Points clés en 3-5 bullet points

### 2. ARCHITECTURE DU SYSTÈME
- Diagramme des composants
- Flux de données complet
- Interactions entre services

### 3. ANALYSE DÉTAILLÉE PAR COMPOSANT

Pour chaque composant majeur :
- **Fichier** : Nom et chemin
- **Rôle** : Ce qu'il fait
- **Qualité** : Code quality (/10)
- **Problèmes** : Bugs ou problèmes identifiés
- **Améliorations** : Suggestions d'amélioration

Composants à analyser :
- Cron Manager
- Newsletter Scheduler
- BullMQ Queue & Worker
- Newsletter Service (HTML + SMTP)
- API Routes
- Frontend Dashboard

### 4. MODÈLES DE DONNÉES

Pour chaque modèle :
- Champs et leur pertinence
- Relations
- Indexes manquants ou suggérés
- Validations

### 5. SÉCURITÉ

- Authentification
- Authorisation
- Validation des inputs
- Vulnérabilités potentielles

### 6. PERFORMANCE

- Goulots d'étranglement
- Optimisations suggérées
- Scalabilité

### 7. LOGS & MONITORING

- Système de logging actuel
- Logs manquants suggérés
- Monitoring et alertes
- Debugging experience

### 8. TESTS

- Tests existants
- Couverture de code
- Tests manquants suggérés
- Stratégie de test recommandée

### 9. GESTION DES ERREURS

- Erreurs bien gérées
- Erreurs mal gérées
- Suggestions d'amélioration
- Messages d'erreur utilisateurs

### 10. CONFIGURATION & DÉPLOIEMENT

- Configuration .env
- Documentation de déploiement
- Points de friction
- Risques de deployment

### 11. BONS POINTS ✅

- Ce qui est bien fait
- Patterns intéressants
- Bonnes pratiques

### 12. POINTS À AMÉLIORER ⚠️

- Bugs ou problèmes
- Code smells
- Refactorings suggérés
- Features manquantes

### 13. RECOMMANDATIONS PRIORITAIRES

Classe de 1 (Critique) à 4 (Optionnel) :

**Classe 1 - Critique (Urgent)**
- Problèmes de sécurité
- Bugs qui causent des data loss
- System failures

**Classe 2 - Important (Prochaine itération)**
- Améliorations de performance
- Gestion d'erreurs
- UX critique

**Classe 3 - Moyen (À considérer)**
- Refactorings
- Additional logging
- Nice-to-have features

**Classe 4 - Optionnel (Nice to have)**
- Optimisations mineures
- Documentation additionnelle
- Polish

### 14. CONCLUSION

- Est-ce que le système est production-ready ?
- Quels sont les risques de deployment ?
- Quelles sont les prochaines étapes recommandées ?

---

## 📊 CRITÈRES D'ÉVALUATION

Ta note sur 100 sera basée sur :

| Critère | Points |
|---------|--------|
| **Architecture** | /20 |
| **Code Quality** | /15 |
| **Sécurité** | /15 |
| **Performance** | /10 |
| **Error Handling** | /10 |
| **Tests** | /10 |
| **Documentation** | /10 |
| **Config & Deploy** | /10 |

**Bonus** : +5 points pour des insights exceptionnels

---

## 🎯 INSTRUCTIONS SPÉCIFIQUES

### Pendant l'exploration :

1. **Sois minutieux** : Ne te contente pas de survoler, lis vraiment le code
2. **Prends des notes** : Documente chaque fichier lu avec tes observations
3. **Cherche les patterns** : Identifie les bons et mauvais patterns
4. **Pense "production"** : Est-ce que tiens en charge ? Est-ce scalable ?
5. **Sois critique** : Ne sois pas gentil, sois honnête sur les problèmes

### Pour les problèmes identifiés :

1. **Sois spécifique** : "Erreur dans newsletterScheduler.ts ligne 123"
2. **Explique l'impact** : "Cela cause X quand Y arrive"
3. **Propose une solution** : "Je suggère de faire Z"

### Pour les améliorations :

1. **Priorise** : Pas tout est égal. Utilise le système de classes 1-4
2. **Estime l'effort** : "2-3 heures de dev"
3. **Explique le bénéfice** : "Cela améliore X de Y%"

---

## 🚀 DÉMARRAGE DE L'EXPLORATION

Commence par :

1. Lire ce document en entier
2. Explorer la structure du projet
3. Lire les fichiers de documentation :
   - `README_NEWSLETTERS.md`
   - `SYSTEME_OPERATIONNEL.md`
   - `GUIDE_DEPLOIEMENT_NEWSLETTERS.md`
4. Ensuite, attaquer l'exploration code étape par étape

---

## 📝 FORMAT DE SORTIE

Ton rapport doit être :

- **Complet** : Couvre toutes les étapes
- **Structuré** : Utilise les sections définies
- **Précis** : Noms de fichiers, numéros de lignes
- **Actionnable** : Recommandations concrètes
- **Honnête** : Ne cache pas les problèmes

---

**Tu as le contrôle complet de l'exploration. Prends ton temps, sois minutieux, et produit un rapport de haute qualité.**

Bonne exploration ! 🤖🔍

---

*Prompt créé le 27 Janvier 2026 - Projet LLB-v2*
*Version : 1.0 - Expert en Architecture Logicielle*
