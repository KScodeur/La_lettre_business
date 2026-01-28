# Guide de Tests - Business 2.0

## 📋 Table des matières

1. [Installation](#installation)
2. [Génération des données de test](#génération-des-données-de-test)
3. [Exécution des tests](#exécution-des-tests)
4. [Tests disponibles](#tests-disponibles)
5. [Rapports et résultats](#rapports-et-résultats)
6. [Dépannage](#dépannage)

---

## Installation

### Prérequis

```bash
# Node.js >= 18
node --version

# PostgreSQL
psql --version

# Redis (optionnel pour tests)
redis-cli --version
```

### Installation des dépendances

```bash
# Installer toutes les dépendances
npm install

# Installer les dépendances de test
npm install -D @playwright/test k6
```

### Configuration

```bash
# Copier le fichier d'exemple
cp .env.example .env

# Éditer avec vos configuration
nano .env
```

Variables requises pour les tests :
```bash
DATABASE_URL=postgresql://user:password@localhost:5432/llb_test
JWT_SECRET=test-secret-for-testing
SENDGRID_API_KEY=SG.xxx # Optionnel
REDIS_URL=redis://localhost:6379 # Optionnel
```

---

## Génération des données de test

### Lancer la génération

```bash
npm run test:generate-data
```

### Ce que cela crée

- **2 admins** avec comptes actifs
- **10 annonceurs** avec crédits variés
- **500 abonnés** répartis dans 9 départements
- **~50 annonces** avec différents statuts
- **20 affiliations** actives
- **3 configs newsletters** (daily, weekly, monthly)
- **1 template de newsletter**
- **4 providers d'emails** (SendGrid, SMTP, Export, Webhook)

### Credentials

Après génération, utilisez ces credentials :

```
Admin: test-admin@example.com / Test1234!
Annonceur: test-advertiser@example.com / Test1234!
```

---

## Exécution des tests

### Commandes rapides

```bash
# Smoke test (validation rapide après déploiement)
npm run test:smoke

# Tests unitaires
npm run test:unit

# Tests d'intégration
npm run test:integration

# Tests E2E complets
npm run test:e2e

# Tests E2E avec interface visuelle
npm run test:e2e:ui

# Tests de performance (léger)
npm run test:perf

# Tests de charge (lourd)
npm run test:load

# Monitoring de performance
npm run test:monitor

# TOUS les tests
npm run test:all
```

### Smoke Test

À exécuter **après chaque déploiement** :

```bash
npm run test:smoke
```

Vérifie :
- ✅ Connexion database
- ✅ API responsive
- ✅ Données présentes
- ✅ Configuration valide

Durée : ~5 secondes

---

## Tests disponibles

### 1. Tests Unitaires 🧪

Testent des fonctions isolées :

```bash
npm run test:unit
```

**Emplacement :** `tests/unit/**/*.test.ts`

**Exemples :**
- Tests des services (newsletterService, emailService)
- Tests des utilitaires (date parsing, validation)
- Tests des helpers

### 2. Tests d'Intégration 🔗

Testent les interactions entre composants :

```bash
npm run test:integration
```

**Emplacement :** `tests/integration/**/*.test.ts`

**Exemples :**
- Tests des routes API complètes
- Tests d'interaction avec la base de données
- Tests du système de queue

### 3. Tests E2E 🎭

Testent les flux utilisateur complets :

```bash
npm run test:e2e
```

**Emplacement :** `tests/e2e/**/*.spec.ts`

**Scénarios :**
1. **Authentification**
   - Login admin
   - Login annonceur
   - Déconnexion
   - Gestion des erreurs

2. **Admin - Utilisateurs**
   - Liste des utilisateurs
   - Bannissement
   - Changement de rôle

3. **Admin - Annonces**
   - Tableau de bord
   - Approbation
   - Rejet
   - Stats

4. **Admin - Newsletters**
   - Configurations
   - Jobs
   - Export HTML
   - Prévisualisation

5. **Admin - Providers Email**
   - Liste des providers
   - Création
   - Modification
   - Test de connexion
   - Stats
   - Priorité

6. **Annonceur**
   - Création d'annonce
   - Dashboard
   - Modification

7. **Abonnés**
   - Inscription
   - Désabonnement

8. **Import CSV**
   - Import valide
   - Rejet invalide
   - Gestion des erreurs

### 4. Tests de Performance ⚡

```bash
npm run test:perf
```

Teste la performance sous charge légère :

- **Charge :** 50 VU (Utilisateurs Virtuels)
- **Durée :** 5 minutes
- **Objectifs :**
  - p95 < 200ms
  - Taux d'erreur < 2%

### 5. Tests de Charge 🚀

```bash
npm run test:load
```

Teste le comportement sous forte charge :

**Scénario Ramp-up :**
- 0 → 100 VU sur 2 min
- 100 VU pendant 5 min
- 100 → 200 VU sur 2 min
- 200 VU pendant 5 min
- Retour à 0

**Scénario Spike :**
- 10 → 500 VU en 1 minute
- Pointe de 500 VU pendant 3 min
- Retour à 10 VU

### 6. Monitoring 📊

```bash
npm run test:monitor
```

Génère un rapport de performance en temps réel :

- **Performance API** (temps de réponse)
- **Métriques Database** (connections, queries lentes)
- **Métriques Email** (envois, délivrabilité)
- **Métriques Système** (CPU, mémoire, disque)

Rapport exporté dans `performance-reports/report-{timestamp}.json`

---

## Rapports et résultats

### Health Score

Le monitoring calcule un **Health Score** de 0 à 100 :

- **90-100** : ✅ EXCELLENT
- **70-89** : ⚠️ GOOD
- **50-69** : ⚠️ FAIR
- **0-49** : ❌ POOR

### Critères de validation

| Métrique | Minimal | Objectif |
|----------|---------|----------|
| Temps de réponse API (p95) | < 500ms | < 200ms |
| Taux d'erreur | < 1% | < 0.1% |
| Disponibilité | > 99% | > 99.9% |
| Chargement frontend | < 3s | < 1s |
| Envoi newsletter (1000) | < 5min | < 2min |
| Taux de délivrabilité | > 95% | > 98% |

### Rapport HTML

Pour les tests Playwright :

```bash
npx playwright test --reporter=html
```

Ouvre le rapport : `playwright-report/index.html`

---

## Dépannage

### Tests qui échouent aléatoirement

**Problème :** Flaky tests (intermittents)

**Solutions :**
```bash
# Réessayer 3 fois
npm run test:e2e -- --repeat-each=3

# Augmenter les timeouts
npx playwright test --timeout=10000
```

### Base de données sale

**Problème :** Tests échouent à cause de données résiduelles

**Solution :**
```bash
# Régénérer les données de test
npm run test:generate-data
```

### Port déjà utilisé

**Problème :** Port 3000 déjà occupé

**Solution :**
```bash
# Tuer le processus
lsof -ti:3000 | xargs kill -9

# Ou utiliser un autre port
PORT=3001 npm start
```

### Tests Playwright - Navigateurs non installés

**Problème :** Playwright n'a pas les navigateurs

**Solution :**
```bash
npx playwright install
npx playwright install-deps
```

### Tests de charge - Trop de mémoire

**Problème :** k6 utilise trop de RAM

**Solution :**
Réduire le nombre de VU dans `tests/k6/newsletter-load-test.js`

```javascript
stages: [
  { duration: '2m', target: 50 },  // Au lieu de 100
  { duration: '5m', target: 50 },  // Au lieu de 100
]
```

---

## Checklist de recette avant mise en production

### Fonctionnalités

- [ ] Authentification (login, logout)
- [ ] CRUD utilisateurs
- [ ] CRUD annonces
- [ ] Approbation modération
- [ ] Import CSV
- [ ] Configuration newsletters
- [ ] Envoi newsletters
- [ ] Export HTML
- [ ] Providers email
- [ ] Tracking (ouvertures, clics)
- [ ] Analytics et stats

### Performance

- [ ] API répond en < 500ms (p95)
- [ ] Frontend charge en < 2s
- [ ] 1000 emails envoyés en < 5min
- [ ] Pas de fuite de mémoire
- [ ] Base de données optimisée

### Sécurité

- [ ] SQL injection bloquée
- [ ] XSS bloqué
- [ ] CSRF protégé
- [ ] Mots de passe hashés
- [ ] Tokens JWT sécurisés
- [ ] Rate limiting actif

### Stabilité

- [ ] Restart automatique en cas de crash
- [ ] Logs d'erreurs complets
- [ ] Monitoring en place
- [ ] Backup automatisé
- [ ] Restore testé

---

## Script de validation complète

Pour valider toute la plateforme d'un coup :

```bash
#!/bin/bash

echo "🚀 Validation complète de Business 2.0"
echo "=====================================\n"

# 1. Générer les données de test
echo "1️⃣ Génération des données de test..."
npm run test:generate-data
echo ""

# 2. Smoke test
echo "2️⃣ Smoke test..."
npm run test:smoke
echo ""

# 3. Tests unitaires
echo "3️⃣ Tests unitaires..."
npm run test:unit
echo ""

# 4. Tests d'intégration
echo "4️⃣ Tests d'intégration..."
npm run test:integration
echo ""

# 5. Tests E2E
echo "5️⃣ Tests E2E..."
npm run test:e2e
echo ""

# 6. Monitoring
echo "6️⃣ Monitoring de performance..."
npm run test:monitor
echo ""

echo "✅ Validation terminée !"
echo "Consultez les rapports dans performance-reports/"
```

Sauvegardez dans `scripts/validate-all.sh` :

```bash
chmod +x scripts/validate-all.sh
./scripts/validate-all.sh
```

---

**Document créé le** : 28 Janvier 2026
**Version** : 1.0
