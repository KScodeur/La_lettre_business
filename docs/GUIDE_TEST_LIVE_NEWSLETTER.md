# 🧪 GUIDE TEST LIVE - VOIR LES JOBS FONCTIONNER

**Date:** 2026-02-02

---

## 📋 TABLE DES MATIÈRES

1. [Prérequis](#prérequis)
2. [Démarrage des Services](#démarrage-des-services)
3. [Lancer le Seed](#lancer-le-seed)
4. [Test Live - Génération Newsletter](#test-live---génération-newsletter)
5. [Test Live - Jobs BullMQ](#test-live---jobs-bullmq)
6. [Monitoring Temps Réel](#monitorage-temps-réel)
7. [Vérification des Résultats](#vérification-des-résultats)

---

## 🚀 PRÉREQUIS

### 1. Vérifier l'installation

```bash
# Vérifier Node.js
node --version  # >= 18

# Vérifier PostgreSQL
pg_isready -h localhost

# Vérifier Redis
redis-cli ping  # doit répondre PONG
```

### 2. Variables d'environnement requises

```bash
# Dans .env à la racine ou server/.env
DATABASE_URL="postgresql://user:password@localhost:5432/llb"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key-min-16-chars"
```

---

## 🔄 DÉMARRAGE DES SERVICES

### Terminal 1: Base de données & API

```bash
cd /var/www/html/LLB-v2/server

# Lancer le serveur backend
npm run dev

# Vous devriez voir:
# ✅ Server running on http://localhost:4000
# ✅ Database connected
# ✅ Redis connected
```

### Terminal 2: Worker Newsletter (BullMQ)

```bash
cd /var/www/html/LLB-v2/server

# Lancer le worker newsletter
npm run worker:newsletter

# Vous devriez voir:
# 📬 Newsletter Worker Started
# ✅ Connected to Redis
# ✅ Processing jobs...
```

### Terminal 3: Frontend (optionnel)

```bash
cd /var/www/html/LLB-v2

# Lancer le frontend
npm run dev

# Accéder à: http://localhost:3000
```

---

## 🌱 LANCER LE SEED

```bash
cd /var/www/html/LLB-v2/server

# Lancer le seed
npm run prisma:seed

# Vous devriez voir:
# ╔════════════════════════════════════════════════════════════╗
# ║  🌱 SEED COMPLET - MULTI-PAYS & MULTI-ANNONCES              ║
# ╚════════════════════════════════════════════════════════════╝
#
# 👤 Creating admin user...
# ✅ User created: Admin Global (admin@llb-test.com)
#
# 👥 Creating users...
#   ✅ User created: Jean Dupont (client.fr.1@test.com)
#   ✅ User created: Marie Martin (client.fr.2@test.com)
#   ...
#
# 📰 Creating ads...
#   ✅ Ad created: [FR][75] Campagne soins premium... (PUBLISHED)
#   ✅ Ad created: [FR][75] Vente privée mode... (SCHEDULED)
#   ...
#
# ✅ Total ads: 22
#
# ⚙️  Creating newsletter configs...
#   ✅ Newsletter config: FR (weekly)
#   ✅ Newsletter config: BE (weekly)
#   ✅ Newsletter config: CH (weekly)
#   ✅ Newsletter config: CA (weekly)
#   ✅ Newsletter config: LU (monthly)
#
# 📋 Creating newsletter jobs...
#   ✅ Job created: FR-75 (COMPLETED)
#   ✅ Job created: FR-All (PENDING, 2026-02-09)
#   ✅ Job created: BE-BRU (PENDING, 2026-02-07)
#   ✅ Job created: CH-All (PENDING, 2026-02-12)
#
# ✅ SEED COMPLETE
```

---

## 📡 TEST LIVE - GÉNÉRATION NEWSLETTER

### Méthode 1: Via cURL (Direct)

```bash
# Dans un nouveau terminal

# 1. Se connecter et récupérer le token admin
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@llb-test.com","password":"Admin123!"}' \
    | jq -r '.token')

echo "Token: $TOKEN"

# 2. Tester la preview API pour France - Département 75
echo "📰 Test Preview - FR-75"
curl -X GET "http://localhost:4000/api/newsletters/preview?country=FR&department=75" \
    -H "Authorization: Bearer $TOKEN" | jq '.'

# Résultat attendu:
# {
#   "items": [
#     { "type": "CLIENT", "ad": {...}, "title": "...", "body": "..." },
#     { "type": "CLIENT", "ad": {...}, "title": "...", "body": "..." },
#     { "type": "AFFILIATE", "affiliate": {...}, "title": "...", "body": "..." }
#   ],
#   "totalAds": 2,
#   "totalAffiliates": 1
# }
```

### Méthode 2: Via Interface Admin

```bash
# Ouvrir le navigateur sur: http://localhost:3000/login

# Se connecter:
# Email: admin@llb-test.com
# Password: Admin123!

# Aller dans: Admin → Newsletters

# Dans la section "Génération de Preview":
# 1. Sélectionner Pays: FR
# 2. Sélectionner Département: 75
# 3. Cliquer sur "Générer la preview"

# VOIR LE RÉSULTAT EN DIRECT:
# - Les annonces disponibles s'affichent
# - Les offres affiliées s'affichent
# - Le nombre total d'items est calculé
```

---

## 🔄 TEST LIVE - JOBS BULLMQ

### 1. Voir les jobs existants

```bash
# Via API
TOKEN="your-admin-token"

curl -X GET "http://localhost:4000/api/newsletters/jobs" \
    -H "Authorization: Bearer $TOKEN" | jq '.[] | {id, country, department, status, scheduledAt}'

# Résultat attendu:
# {
#   "id": "seed-job-fr-75",
#   "country": "FR",
#   "department": "75",
#   "status": "COMPLETED",
#   "scheduledAt": "2026-01-26T09:00:00.000Z"
# },
# {
#   "id": "seed-job-fr-all",
#   "country": "FR",
#   "department": null,
#   "status": "PENDING",
#   "scheduledAt": "2026-02-09T09:00:00.000Z"
# },
# ...
```

### 2. Créer un nouveau job en direct

```bash
# Créer un job pour France - National - dans 1 heure
SCHEDULED_DATE=$(date -u +%Y-%m-%dT%H:%M:%SZ -d "+1 hour")

curl -X POST "http://localhost:4000/api/newsletters/send" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"country\": \"FR\",
        \"department\": null,
        \"scheduledAt\": \"$SCHEDULED_DATE\"
    }" | jq '.'

# Résultat attendu:
# {
#   "id": "new-job-id",
#   "country": "FR",
#   "department": null,
#   "status": "PENDING",
#   "scheduledAt": "2026-02-02T10:00:00.000Z",
#   "items": [...]
# }
```

### 3. Voir le worker traiter le job en direct

**Dans le terminal du worker (Terminal 2), vous devriez voir:**

```
📬 Newsletter Worker Started
✅ Connected to Redis
✅ BullMQ queue ready

# Quand un job est créé:
🔄 Processing job: <job-id>
📊 Loading ads for FR-All...
📰 Found 5 ads
💼 Found 2 affiliate offers
🎯 Total items: 7
✅ Job completed successfully
```

---

## 📊 MONITORING TEMPS RÉEL

### Via l'interface Admin BullBoard

```bash
# Si BullBoard est configuré, ouvrir:
http://localhost:4000/admin/bullboard

# Vous verrez:
# - Queue: newsletter-queue
# - Jobs: en attente, actifs, complétés
# - Workers: actifs, inactifs
# - Metrics: traitements, échecs, etc.
```

### Via Redis CLI

```bash
# Connecter à Redis
redis-cli

# Voir toutes les clés BullMQ
KEYS bull:*

# Voir la queue
LRANGE bull:newsletter-queue:waiting 0 10

# Voir les jobs en cours
LPOP bull:newsletter-queue:active

# Voir les jobs complétés
LRANGE bull:newsletter-queue:completed 0 10
```

### Via l'API de monitoring

```bash
# Voir les jobs récents
curl -X GET "http://localhost:4000/api/newsletters/jobs?limit=10" \
    -H "Authorization: Bearer $TOKEN" | jq '.[] | {
        id,
        country,
        status,
        sentAt,
        scheduledAt,
        items: (.items | length)
      }'

# Résultat attendu:
# [
#   {
#     "id": "seed-job-fr-75",
#     "country": "FR",
#     "status": "COMPLETED",
#     "sentAt": "2026-01-26T09:00:00.000Z",
#     "scheduledAt": "2026-01-26T09:00:00.000Z",
#     "items": 3
#   },
#   ...
# ]
```

---

## 🔍 VÉRIFICATION DES RÉSULTATS

### 1. Vérifier le contenu HTML généré

```bash
# Récupérer les jobs avec HTML généré
curl -X GET "http://localhost:4000/api/newsletters/jobs" \
    -H "Authorization: Bearer $TOKEN" | jq '.[] | select(.generatedHtml != null) | {id, country, htmlGeneratedAt}'

# Télécharger le HTML d'un job spécifique
JOB_ID="seed-job-fr-75"

curl -X GET "http://localhost:4000/api/newsletters/jobs/$JOB_ID/html" \
    -H "Authorization: Bearer $TOKEN" \
    -o newsletter-fr-75.html

# Ouvrir le fichier pour vérifier
open newsletter-fr-75.html  # macOS
xdg-open newsletter-fr-75.html  # Linux
```

### 2. Vérifier les items d'un job

```bash
JOB_ID="seed-job-fr-75"

# Récupérer les items du job
curl -X GET "http://localhost:4000/api/newsletters/jobs/$JOB_ID" \
    -H "Authorization: Bearer $TOKEN" | jq '{
        id,
        country,
        department,
        status,
        items: .items | map({
          type,
          position,
          title: if .type == "CLIENT" then .ad.title else .affiliate.title,
          body: if .type == "CLIENT" then .ad.body else .affiliate.body
        })
      }'

# Résultat attendu:
# {
#   "id": "seed-job-fr-75",
#   "country": "FR",
#   "department": "75",
#   "status": "COMPLETED",
#   "items": [
#     {
#       "type": "CLIENT",
#       "position": 0,
#       "title": "Campagne soins premium Paris - Active",
#       "body": "Découvrez la clinique qui..."
#     },
#     ...
#   ]
# }
```

### 3. Vérifier les analytics d'un job

```bash
JOB_ID="seed-job-fr-75"

curl -X GET "http://localhost:4000/api/analytics/newsletter-stats/$JOB_ID" \
    -H "Authorization: Bearer $TOKEN" | jq '.'

# Résultat attendu:
# {
#   "jobId": "seed-job-fr-75",
#   "totalSent": 44,
#   "uniqueOpens": 12,
#   "uniqueClicks": 5,
#   "openRate": 27.3,
#   "clickRate": 11.4,
#   "scheduledAt": "2026-01-26T09:00:00.000Z",
#   "sentAt": "2026-01-26T09:00:00.000Z",
#   "status": "COMPLETED"
# }
```

---

## 🎯 SCÉNARIO DE TEST COMPLET

### Test 1: Créer et traiter un job en temps réel

```bash
#!/bin/bash

echo "🧪 TEST COMPLET - JOB NEWSLETTER LIVE"
echo "================================="

# 1. Se connecter
echo "1️⃣  Authentification..."
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@llb-test.com","password":"Admin123!"}' \
    | jq -r '.token')

if [ -z "$TOKEN" ]; then
    echo "❌ Erreur d'authentification"
    exit 1
fi

echo "✅ Authentifié !"
echo ""

# 2. Créer un job
echo "2️⃣  Création d'un job newsletter..."
SCHEDULED_DATE=$(date -u +%Y-%m-%dT%H:%M:%SZ -d "+2 minutes")

JOB_RESPONSE=$(curl -s -X POST "http://localhost:4000/api/newsletters/send" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"country\": \"FR\",
        \"department\": \"33\",
        \"scheduledAt\": \"$SCHEDULED_DATE\"
    }")

JOB_ID=$(echo $JOB_RESPONSE | jq -r '.id')

if [ -z "$JOB_ID" ]; then
    echo "❌ Erreur de création du job"
    echo "Réponse: $JOB_RESPONSE"
    exit 1
fi

echo "✅ Job créé: $JOB_ID"
echo "   Scheduled: $SCHEDULED_DATE"
echo ""

# 3. Attendre et vérification
echo "3️⃣  En attente de traitement (10s)..."
sleep 10

# Vérifier le statut
curl -s -X GET "http://localhost:4000/api/newsletters/jobs/$JOB_ID" \
    -H "Authorization: Bearer $TOKEN" | jq '.'

echo ""
echo "4️⃣  Vérification des items..."
curl -s -X GET "http://localhost:4000/api/newsletters/jobs/$JOB_ID" \
    -H "Authorization: Bearer $TOKEN" | jq '.items | length'

echo ""
echo "✅ TEST COMPLET !"
echo "   → Job créé: $JOB_ID"
echo "   → Vérifier dans l'interface admin pour voir le HTML généré"
```

### Utiliser le script de test live

Créer un script `test-live.sh`:

```bash
#!/bin/bash
set -e

echo "🧪 TEST LIVE - JOBS NEWSLETTER"
echo "===================================="

# Couleurs
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Configuration
API_URL="http://localhost:4000"
ADMIN_EMAIL="admin@llb-test.com"
ADMIN_PASSWORD="Admin123!"

# Fonction pour colorer
log() {
    echo -e "${2}$1${NC}"
}

log "${GREEN}1️⃣  Authentification...${NC}"
TOKEN=$(curl -s -X POST ${API_URL}/api/auth/login \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}" \
    | jq -r '.token')

if [ -z "$TOKEN" ]; then
    log "${YELLOW}❌ Erreur d'authentification${NC}"
    exit 1
fi

log "${GREEN}   ✅ Connecté !${NC}"
echo ""

log "${GREEN}2️⃣  Création d'un job...${NC}"
SCHEDULED_DATE=$(date -u +%Y-%m-%dT%H:%M:%SZ -d "+5 minutes")

JOB_RESPONSE=$(curl -s -X POST ${API_URL}/api/newsletters/send \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"country\": \"FR\",
        \"department\": \"75\",
        \"scheduledAt\": \"$SCHEDULED_DATE\"
    }")

JOB_ID=$(echo $JOB_RESPONSE | jq -r '.id')
JOB_STATUS=$(echo $JOB_RESPONSE | jq -r '.status')
JOB_DATE=$(echo $JOB_RESPONSE | jq -r '.scheduledAt')
ITEMS_COUNT=$(echo $JOB_RESPONSE | jq '.items | length')

log "${GREEN}   ✅ Job créé: $JOB_ID${NC}"
log "${YELLOW}   📅 Programmé pour: $JOB_DATE${NC}"
log "${YELLOW}   📰 Items: $ITEMS_COUNT${NC}"
echo ""

log "${GREEN}3️⃣  Surveillance du traitement...${NC}"
log "${YELLOW}   ⏳  En attente de traitement...${NC}"

# Attendre et vérifie le statut toutes les 5 secondes
for i in {1..6}; do
    sleep 5
    STATUS=$(curl -s -X GET ${API_URL}/api/newsletters/jobs/$JOB_ID \
        -H "Authorization: Bearer $TOKEN" \
        | jq -r '.status')

    if [ "$STATUS" = "COMPLETED" ]; then
        log "${GREEN}   ✅ Job traité avec succès !${NC}"
        break
    elif [ "$STATUS" = "FAILED" ]; then
        log "${YELLOW}   ⚠️  Job échoué${NC}"
        break
    else
        echo -e "\r   [$i/6] En attente... (Statut: $STATUS)"
    fi
done

echo ""
log "${GREEN}4️⃣  Vérification finale...${NC}"

curl -s -X GET ${API_URL}/api/newsletters/jobs/$JOB_ID \
    -H "Authorization: Bearer $TOKEN" | jq '.'

echo ""
log "${GREEN}✅ TEST LIVE TERMINÉ !${NC}"
log "${GREEN}   → Vérifier le job dans l'interface admin${NC}"
```

Lancer avec:
```bash
chmod +x test-live.sh
./test-live.sh
```

---

## 📱 VUE DANS L'INTERFACE ADMIN

### 1. Page Admin → Newsletters

**URL:** http://localhost:3000/admin/newsletters

**Ce que vous voyez:**
- Liste des configs newsletter par pays
- Bouton "Générer la preview"
- Liste des jobs avec statuts
- Filtres par pays/département

### 2. Générer une preview en direct

1. Sélectionner **Pays**: FR
2. Sélectionner **Département**: 75
3. Cliquer sur **"Générer la preview"**

**Ce qui s'affiche:**
- Liste des annonces disponibles (titre, body, image)
- Liste des offres affiliées
- Compteur d'items
- Bouton "Exporter HTML"

### 3. Voir les détails d'un job

Cliquer sur un job dans la liste pour voir:
- Informations du job (pays, département, date)
- Statut (PENDING, PROCESSING, COMPLETED, FAILED)
- Liste des items inclus
- HTML généré (si disponible)
- Boutons d'action (générer HTML, exporter, supprimer)

### 4. Voir les analytics

Si le job est COMPLETED et envoyé, vous verrez:
- Emails envoyés
- Taux d'ouverture
- Taux de clic
- Liste des abonnés qui ont ouvert

---

## 🐛 DÉPANNAGE

### Le worker ne traite pas les jobs

```bash
# Vérifier que le worker tourne
ps aux | grep "worker:newsletter"

# Vérifier Redis
redis-cli ping

# Vérifier la queue
redis-cli
> KEYS bull:newsletter-queue:*
> LLEN bull:newsletter-queue:waiting
```

### Le job reste en statut PENDING

```bash
# Vérifier les logs du worker
tail -f server/logs/worker.log

# Vérifier s'il y a des erreurs
curl -X GET "http://localhost:4000/api/newsletters/jobs/$JOB_ID" \
    -H "Authorization: Bearer $TOKEN" | jq '.'
```

### Pas de HTML généré

```bash
# Générer le HTML manuellement
curl -X POST "http://localhost:4000/api/newsletters/jobs/$JOB_ID/generate-html" \
    -H "Authorization: Bearer $TOKEN"

# Vérifier le statut
curl -X GET "http://localhost:4000/api/newsletters/jobs/$JOB_ID" \
    -H "Authorization: Bearer $TOKEN" | jq '.htmlGeneratedAt'
```

---

## 📈 CHECKLIST DE VALIDATION

### Job créé correctement
- [ ] L'ID du job est retourné
- [ ] Le statut est PENDING
- [ ] La date programmée est correcte
- [ ] Les items sont inclus

### Job traité correctement
- [ ] Le statut passe à PROCESSING
- [ ] Le statut passe à COMPLETED
- [ ] Le HTML est généré
- [ ] La date d'envoi est renseignée

### Contenu correct
- [ ] Les annonces sont incluses
- [ ] Les affiliés sont inclus si disponibles
- [ ] Le HTML est valide
- [ ] Les images sont incluses (ou placeholders)
- [ ] Les liens sont fonctionnels

---

## 🎯 RÉSUMÉ - CE QUE VOUS VERREZ EN LIVE

### Via les terminaux:
- **Terminal 1:** Serveur backend - Logs API
- **Terminal 2:** Worker - Logs de traitement des jobs
- **Terminal 3:** Tests cURL - Réponses API

### Via l'interface:
- **Page Admin → Newsletters**: Vue d'ensemble
- **Générateur de preview**: Création en direct
- **Liste des jobs**: Statuts temps réel
- **Détails job**: Contenu complet + HTML
- **Analytics**: Statistiques d'ouverture/clic

### Via Redis:
- **Queue bull:newsletter-queue**: Jobs en attente
- **Jobs actifs**: Jobs en cours de traitement
- **Jobs complétés**: Historique

---

## 🚀 LANCEMENT RAPIDE

```bash
# 1. Démarrer le serveur
cd server && npm run dev

# 2. Démarrer le worker (autre terminal)
cd server && npm run worker:newsletter

# 3. Lancer le seed
cd server && npm run prisma:seed

# 4. Tester la preview
curl -X GET "http://localhost:4000/api/newsletters/preview?country=FR&department=75" \
    -H "Authorization: Bearer $(curl -s -X POST http://localhost:4000/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@llb-test.com","password":"Admin123!"}' | jq -r '.token')"

# 5. Observer le worker traiter les jobs
# (le worker va automatiquement traiter les jobs programmés)
```

---

**C'est tout ! Vous pouvez maintenant voir les jobs fonctionner en live !** 🎉
