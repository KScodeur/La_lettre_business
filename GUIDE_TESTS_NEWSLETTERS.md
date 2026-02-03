# 🧪 Guide Complet de Tests - Système de Newsletters

**Tests manuels et automatiques pour valider tout le système**

---

## 📋 Table des matières

1. [Prérequis](#prérequis)
2. [Préparation de l'environnement](#préparation-de-lenvironnement)
3. [Tests Backend - API](#tests-backend---api)
4. [Tests Frontend - Interface Admin](#tests-frontend---interface-admin)
5. [Tests BullMQ - Worker](#tests-bullmq---worker)
6. [Tests Tracking - Analytics](#tests-tracking---analytics)
7. [Scripts de test automatisés](#scripts-de-test-automatisés)
8. [Checklist complète](#checklist-complète)

---

## 🚀 Prérequis

### 1. Vérifier l'environnement

```bash
# Vérifier Node.js
node --version  # >= 18

# Vérifier PostgreSQL
psql --version

# Vérifier Redis
redis-cli --version

# Vérifier que le serveur est lancé
curl http://localhost:4000/health
```

### 2. Démarrer les services

```bash
# Terminal 1: Serveur backend
cd server
npm run dev

# Terminal 2: Frontend (si pas déjà lancé)
cd ..
npm run dev

# Terminal 3: Redis (si pas déjà lancé)
redis-server

# Terminal 4: Worker newsletter
cd server
npm run worker:newsletter
```

---

## 📦 Préparation de l'environnement

### Seed des données de test

```bash
# Aller à la racine
cd /var/www/html/LLB-v2

# Reset et seed
npx prisma migrate reset --force
npx prisma db seed
```

**Données créées par le seed :**
- 1 admin (admin@demo.com / Admin123!)
- 2 clients (client1@demo.com, client2@demo.com)
- 4 annonces (publiées, programmées)
- 1 newsletter job (PENDING)
- 3 abonnés newsletter
- 2 offres affiliées

---

## 🔧 Tests Backend - API

### Test 1 : Login Admin

```bash
# Récupérer le token admin
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@demo.com",
    "password": "Admin123!"
  }' | jq

# Sauvegarder le token
export ADMIN_TOKEN="votre_token_ici"
```

**Résultat attendu :**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "email": "admin@demo.com",
    "role": "ADMIN"
  }
}
```

### Test 2 : Lister les configurations newsletter

```bash
curl -X GET http://localhost:4000/api/newsletters/configs \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq
```

**Résultat attendu :**
```json
[
  {
    "id": "...",
    "country": "France",
    "frequency": "weekly",
    "day": "Monday",
    "time": "09:00",
    "active": true
  }
]
```

### Test 3 : Preview des items

```bash
curl -X POST http://localhost:4000/api/newsletters/preview \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "departmentCode": "75",
    "country": "France"
  }' | jq
```

**Résultat attendu :**
- Tableau d'items (annonces clients + affiliés)
- Entre 5 et 10 items
- Types "CLIENT" et "AFFILIATE"

### Test 4 : Preview HTML

```bash
curl -X POST http://localhost:4000/api/newsletters/preview-html \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "departmentCode": "75",
    "country": "France"
  }' | jq -r '.html' > newsletter-preview.html

# Ouvrir le fichier
xdg-open newsletter-preview.html  # Linux
open newsletter-preview.html      # macOS
```

**Vérifications :**
- [ ] Le HTML s'affiche correctement
- [ ] Les annonces sont visibles
- [ ] Les images chargent (ou placeholders)
- [ ] Les liens sont cliquables
- [ ] Le design est appliqué

### Test 5 : Lister les jobs

```bash
curl -X GET "http://localhost:4000/api/newsletters/jobs" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq
```

**Résultat attendu :**
```json
[
  {
    "id": "...",
    "country": "France",
    "departmentCode": "75",
    "status": "PENDING",
    "scheduledAt": "2026-02-03T09:00:00.000Z",
    "items": [...]
  }
]
```

### Test 6 : Voir le HTML d'un job

```bash
# Remplacer JOB_ID par l'ID d'un job existant
curl -X GET "http://localhost:4000/api/newsletters/jobs/JOB_ID/html" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.html' > job-html.html
```

### Test 7 : Exporter le HTML d'un job

```bash
curl -X GET "http://localhost:4000/api/newsletters/jobs/JOB_ID/export" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  --output newsletter-export.html
```

### Test 8 : Envoyer une newsletter manuellement

```bash
curl -X POST http://localhost:4000/api/newsletters/send \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "departmentCode": "75",
    "country": "France"
  }' | jq
```

**Résultat attendu :**
- Status 202 (Accepted) si BullMQ actif
- Status 201 (Created) si envoi direct

---

## 🖥️ Tests Frontend - Interface Admin

### Test 1 : Connexion admin

1. Aller sur http://localhost:3000/login
2. Email: `admin@demo.com`
3. Password: `Admin123!`
4. Cliquer sur "Se connecter"

**Vérifier :**
- [ ] Redirection vers le dashboard admin
- [ ] Le nom de l'admin est affiché
- [ ] Le menu admin est visible

### Test 2 : Navigation vers Newsletters

1. Dans le menu, cliquer sur "Admin"
2. Puis sur "Newsletters"

**Vérifier :**
- [ ] La page Newsletters charge
- [ ] Les onglets sont visibles (Jobs, Configs, Templates)
- [ ] Aucune erreur console

### Test 3 : Liste des jobs

1. Aller sur l'onglet "Jobs"
2. Vérifier la liste des jobs

**Vérifier :**
- [ ] Les jobs sont listés
- [ ] Les statuts sont affichés (PENDING, SENT, etc.)
- [ ] Les dates sont correctes
- [ ] Le pays et département sont affichés

### Test 4 : Voir le détail d'un job

1. Cliquer sur un job dans la liste
2. Vérifier les détails

**Vérifier :**
- [ ] Les items sont listés
- [ ] Le type de chaque item (CLIENT/AFFILIATE)
- [ ] Les informations de chaque item
- [ ] Le bouton "Voir HTML" fonctionne

### Test 5 : Générateur de preview

1. Aller sur l'onglet "Preview"
2. Sélectionner "France" comme pays
3. Sélectionner "75" comme département
4. Cliquer sur "Générer la preview"

**Vérifier :**
- [ ] La preview s'affiche
- [ ] Les annonces clients sont visibles
- [ ] Les offres affiliées sont visibles
- [ ] Les images chargent
- [ ] Le bouton "Exporter HTML" fonctionne

### Test 6 : Configuration des newsletters

1. Aller sur l'onglet "Configs"
2. Vérifier les configurations

**Vérifier :**
- [ ] La config France est listée
- [ ] Les paramètres sont corrects (fréquence, jour, heure)
- [ ] Le toggle actif/inactif fonctionne

### Test 7 : Modifier une config

1. Sur une config, cliquer sur "Modifier"
2. Changer la fréquence
3. Sauvegarder

**Vérifier :**
- [ ] La modification est sauvegardée
- [ ] Un message de succès apparaît
- [ ] La liste est mise à jour

---

## 🔄 Tests BullMQ - Worker

### Test 1 : Vérifier Redis

```bash
# Vérifier que Redis tourne
redis-cli ping
# Réponse attendue: PONG

# Vérifier les clés
redis-cli
> KEYS bull:*
> KEYS bull:newsletter-queue:*
```

### Test 2 : Lancer le worker

```bash
cd server
npm run worker:newsletter
```

**Logs attendus :**
```
📬 Newsletter Worker Started
✅ Worker listening on queue: newsletter-dispatch
```

### Test 3 : Créer un job manuellement

```bash
curl -X POST http://localhost:4000/api/newsletters/send \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "departmentCode": "75",
    "country": "France"
  }' | jq
```

**Dans les logs du worker, vous devriez voir :**
```
🔄 Processing job: <job-id>
📊 Newsletter job found: <job-id>
⏳ Status update: GENERATING
💾 Saving HTML file...
⏳ Status update: SENDING
📧 Sending newsletter to X subscribers
✅ Job completed successfully
```

### Test 4 : Vérifier les jobs dans BullBoard

1. Aller sur http://localhost:4000/bullboard (ou l'URL configurée)
2. Sélectionner la queue "newsletter-dispatch"

**Vérifier :**
- [ ] Les jobs sont listés
- [ ] Les statuts sont corrects
- [ ] Les détails des jobs sont visibles
- [ ] Les logs sont accessibles

---

## 📊 Tests Tracking - Analytics

### Test 1 : Vérifier les liens trackés

1. Générer une preview HTML
2. Ouvrir le fichier HTML
3. Inspecter les liens

**Vérifier :**
- [ ] Les liens sont au format `/track/...`
- [ ] L'URL de redirection est dans les paramètres
- [ ] Le subscriberId est dans le lien

### Test 2 : Pixel de tracking ouverture

Dans le HTML généré, vérifier la présence du pixel :

```html
<img src="http://localhost:4000/analytics/open/subscriberId/jobId" width="1" height="1" />
```

### Test 3 : Simuler une ouverture

```bash
# Simuler l'ouverture d'une newsletter
curl -X GET "http://localhost:4000/analytics/open/SUBSCRIBER_ID/JOB_ID"
```

**Vérifier dans la base de données :**
```sql
-- Vérifier que l'ouverture est enregistrée
SELECT * FROM "AnalyticsEvent"
WHERE type = 'OPEN'
AND "subscriberId" = 'SUBSCRIBER_ID'
AND "newsletterJobId" = 'JOB_ID';
```

### Test 4 : Simuler un clic

```bash
# Créer un lien tracké
TRACKED_URL="http://localhost:4000/track/abc123?redirect=https://example.com"

# Simuler un clic
curl -X GET "$TRACKED_URL"
```

**Vérifier :**
- [ ] Redirection vers l'URL cible
- [ ] L'événement est enregistré en base

---

## 🤖 Scripts de test automatisés

### Script 1 : Test complet du workflow

Créer le fichier `scripts/test-newsletter-complete.sh` :

```bash
#!/bin/bash

# ===========================================
# SCRIPT DE TEST COMPLET - NEWSLETTERS
# ===========================================

set -e  # Arrêter en cas d'erreur

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}  TEST COMPLET - NEWSLETTERS            ${NC}"
echo -e "${YELLOW}========================================${NC}"
echo ""

# Configuration
API_URL="http://localhost:4000"
ADMIN_EMAIL="admin@demo.com"
ADMIN_PASSWORD="Admin123!"

# Test 1: Health check
echo -e "${YELLOW}[1/8]${NC} Health check..."
if curl -s "$API_URL/health" > /dev/null; then
  echo -e "${GREEN}✅${NC} Serveur OK"
else
  echo -e "${RED}❌${NC} Serveur KO"
  exit 1
fi

# Test 2: Login
echo -e "${YELLOW}[2/8]${NC} Login admin..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$ADMIN_EMAIL\",
    \"password\": \"$ADMIN_PASSWORD\"
  }")

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.token')
if [ "$TOKEN" != "null" ] && [ -n "$TOKEN" ]; then
  echo -e "${GREEN}✅${NC} Login OK, token reçu"
else
  echo -e "${RED}❌${NC} Login KO"
  exit 1
fi

# Test 3: Lister les configs
echo -e "${YELLOW}[3/8]${NC} Lister les configs..."
CONFIGS=$(curl -s -X GET "$API_URL/api/newsletters/configs" \
  -H "Authorization: Bearer $TOKEN")
CONFIG_COUNT=$(echo $CONFIGS | jq '. | length')
echo -e "${GREEN}✅${NC} $CONFIG_COUNT configuration(s) trouvée(s)"

# Test 4: Preview items
echo -e "${YELLOW}[4/8]${NC} Preview items (75/France)..."
PREVIEW=$(curl -s -X POST "$API_URL/api/newsletters/preview" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"departmentCode": "75", "country": "France"}')
ITEM_COUNT=$(echo $PREVIEW | jq '. | length')
echo -e "${GREEN}✅${NC} $ITEM_COUNT item(s) trouvé(s)"

# Test 5: Preview HTML
echo -e "${YELLOW}[5/8]${NC} Preview HTML..."
HTML_RESPONSE=$(curl -s -X POST "$API_URL/api/newsletters/preview-html" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"departmentCode": "75", "country": "France"}')
HTML=$(echo $HTML_RESPONSE | jq -r '.html')
if [ -n "$HTML" ]; then
  echo -e "${GREEN}✅${NC} HTML généré ($(echo $HTML | wc -c) caractères)"
else
  echo -e "${RED}❌${NC} HTML non généré"
fi

# Test 6: Lister les jobs
echo -e "${YELLOW}[6/8]${NC} Lister les jobs..."
JOBS=$(curl -s -X GET "$API_URL/api/newsletters/jobs" \
  -H "Authorization: Bearer $TOKEN")
JOB_COUNT=$(echo $JOBS | jq '. | length')
echo -e "${GREEN}✅${NC} $JOB_COUNT job(s) trouvé(s)"

# Test 7: Sauvegarder un preview
echo -e "${YELLOW}[7/8]${NC} Sauvegarder le preview..."
echo "$HTML" > /tmp/newsletter-preview-test.html
echo -e "${GREEN}✅${NC} Preview sauvegardé dans /tmp/newsletter-preview-test.html"

# Test 8: Créer un job (optionnel)
read -p "$(echo -e ${YELLOW}Créer un job d'envoi ? (y/N) ${NC})" -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo -e "${YELLOW}[8/8]${NC} Créer un job d'envoi..."
  SEND_RESPONSE=$(curl -s -X POST "$API_URL/api/newsletters/send" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"departmentCode": "75", "country": "France"}')
  echo -e "${GREEN}✅${NC} Job créé"
  echo $SEND_RESPONSE | jq '.'
else
  echo -e "${YELLOW}[8/8]${NC} Création job ignoré"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  ✅ TESTS TERMINÉS AVEC SUCCÈS         ${NC}"
echo -e "${GREEN}========================================${NC}"
```

**Utilisation :**
```bash
chmod +x scripts/test-newsletter-complete.sh
./scripts/test-newsletter-complete.sh
```

### Script 2 : Test du worker uniquement

Créer le fichier `scripts/test-worker.sh` :

```bash
#!/bin/bash

echo "🧪 Test du Worker Newsletter"
echo ""

# Vérifier Redis
echo "1️⃣ Vérification Redis..."
if redis-cli ping > /dev/null 2>&1; then
  echo "✅ Redis OK"
else
  echo "❌ Redis KO"
  exit 1
fi

# Vérifier les jobs dans la queue
echo ""
echo "2️⃣ Jobs dans la queue..."
redis-cli KEYS "bull:newsletter-queue:*"

# Compter les jobs en attente
echo ""
echo "3️⃣ Jobs en attente..."
WAITING=$(redis-cli LLEN "bull:newsletter-queue:waiting")
echo "Jobs en attente: $WAITING"

# Compter les jobs actifs
echo ""
echo "4️⃣ Jobs actifs..."
ACTIVE=$(redis-cli LLEN "bull:newsletter-queue:active")
echo "Jobs actifs: $ACTIVE"

# Compter les jobs terminés
echo ""
echo "5️⃣ Jobs terminés..."
COMPLETED=$(redis-cli SCARD "bull:newsletter-queue:completed")
echo "Jobs terminés: $COMPLETED"

echo ""
echo "✅ Test terminé"
```

---

## ✅ Checklist complète

### Préparation
- [ ] PostgreSQL démarré
- [ ] Redis démarré
- [ ] Backend démarré
- [ ] Frontend démarré
- [ ] Worker démarré
- [ ] Seed exécuté
- [ ] Admin connecté

### Backend API
- [ ] Login admin fonctionne
- [ ] GET /configs retourne les configs
- [ ] POST /preview retourne les items
- [ ] POST /preview-html génère du HTML
- [ ] GET /jobs liste les jobs
- [ ] GET /jobs/:id/html retourne le HTML
- [ ] GET /jobs/:id/export télécharge le HTML
- [ ] POST /send crée un job

### Frontend Admin
- [ ] Page Newsletters charge
- [ ] Onglet Jobs fonctionne
- [ ] Onglet Configs fonctionne
- [ ] Onglet Preview fonctionne
- [ ] Génération preview fonctionne
- [ ] Export HTML fonctionne
- [ ] Modification config fonctionne

### Worker BullMQ
- [ ] Worker démarre sans erreur
- [ ] Worker traite les jobs
- [ ] Jobs passent en statut SENT
- [ ] HTML sauvegardé
- [ ] Emails envoyés (si provider configuré)

### Tracking Analytics
- [ ] Liens trackés présents
- [ ] Pixel tracking présent
- [ ] Ouvertures enregistrées
- [ ] Clics enregistrés
- [ ] Stats disponibles dans l'admin

---

## 🐛 Dépannage

### Problème : Worker ne démarre pas

```bash
# Vérifier Redis
redis-cli ping

# Vérifier REDIS_URL
echo $REDIS_URL

# Vérifier la connexion
redis-cli -u $REDIS_URL ping
```

### Problème : Jobs restent en PENDING

```bash
# Vérifier les jobs dans Redis
redis-cli
> KEYS bull:newsletter-queue:*
> LLEN bull:newsletter-queue:waiting
> LRANGE bull:newsletter-queue:waiting 0 -1
```

### Problème : HTML ne s'affiche pas

```bash
# Vérifier les URLs d'images
cat newsletter-preview.html | grep -o 'src="[^"]*"'

# Vérifier les URLs de liens
cat newsletter-preview.html | grep -o 'href="[^"]*"'
```

### Problème : Emails non reçus

```bash
# Vérifier la configuration email
cat .env | grep -E "(SENDGRID|SMTP)"

# Vérifier les logs
tail -f server/logs/app.log | grep -i email
```

---

## 📈 Métriques de succès

| Métrique | Objectif | Comment mesurer |
|----------|----------|-----------------|
| Temps de génération HTML | < 3s | Chronométrer le preview |
| Temps de traitement job | < 10s | Observer le worker |
| Taux de réussite envoi | > 95% | Vérifier les logs |
| Ouvertures trackées | 100% | Simuler ouverture |
| Clics trackés | 100% | Simuler clic |

---

**Date de création :** 2026-02-03
**Version :** 1.0
