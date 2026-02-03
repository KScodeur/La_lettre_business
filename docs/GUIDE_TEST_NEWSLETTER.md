# 🧪 GUIDE COMPLET DE TEST - WORKFLOW NEWSLETTER

**Date:** 2026-02-02
**Version:** 1.0

---

## 📋 TABLE DES MATIÈRES

1. [Prérequis](#prérequis)
2. [Installation des Données de Test](#installation-des-données-de-test)
3. [Tester la Génération de Newsletters](#tester-la-génération-de-newsletters)
4. [Tester les Jobs BullMQ](#tester-les-jobs-bullmq)
5. [Tester les Exports CSV/PDF](#tester-les-exports-csvpdf)
6. [Vérifier le Workflow Complet](#vérifier-le-workflow-complet)
7. [Dépannage](#dépannage)

---

## 🚀 PRÉREQUIS

### 1. Vérifier que tout est installé

```bash
# Vérifier Node.js
node --version  # Should be >= 18

# Vérifier que le serveur peut démarrer
cd /var/www/html/LLB-v2
npm install
cd server && npm install
```

### 2. Vérifier la configuration

```bash
# Vérifier que .env existe
cat .env

# Variables requises:
# - DATABASE_URL
# - JWT_SECRET
# - REDIS_URL (pour BullMQ)
```

---

## 📦 INSTALLATION DES DONNÉES DE TEST

### Étape 1: Lancer le seed

```bash
# Aller dans le répertoire racine
cd /var/www/html/LLB-v2

# Lancer le seed Prisma
npx prisma db seed

# OU avec la commande npm
npm run seed
```

### Étape 2: Vérifier les données créées

Le seed crée:
- ✅ 1 admin (admin@demo.com)
- ✅ 2 clients (client1@demo.com, client2@demo.com)
- ✅ 4 annonces (publiées, programmées, avec dates passées)
- ✅ 1 job newsletter (PENDING)
- ✅ 1 template newsletter
- ✅ 2 offres affiliées
- ✅ 3 abonnés newsletter
- ✅ 2 packs de crédits
- ✅ 1 code promo

**Comptes de test:**
- Admin: `admin@demo.com` / `Admin123!`
- Client 1: `client1@demo.com` / `Client123!`
- Client 2: `client2@demo.com` / `Client123!`

---

## 📰 TESTER LA GÉNÉRATION DE NEWSLETTERS

### Test 1: Preview via API

```bash
# Démarrer le serveur backend
cd server
npm run dev

# Dans un autre terminal, tester le preview
curl -X GET "http://localhost:4000/api/newsletters/preview?department=75&country=FR" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

**Résultat attendu:**
- Status: 200 OK
- Tableau d'items (annonces + affiliés)
- Au moins 2-3 items dans la réponse

### Test 2: Preview HTML

```bash
curl -X GET "http://localhost:4000/api/newsletters/preview-html?department=75&country=FR" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -o newsletter-preview.html

# Ouvrir le fichier
open newsletter-preview.html  # macOS
xdg-open newsletter-preview.html  # Linux
```

**Vérifier:**
- ✅ Le HTML s'affiche correctement
- ✅ Les annonces sont présentes
- ✅ Les images chargent (ou placeholders)
- ✅ Les liens sont cliquables

### Test 3: Via l'interface Admin

1. Connectez-vous en admin: http://localhost:3000/login
   - Email: admin@demo.com
   - Password: Admin123!

2. Aller dans: **Admin → Newsletters**

3. Tester le générateur de preview:
   - Sélectionner département: "75"
   - Sélectionner pays: "FR"
   - Cliquer sur "Générer la preview"

4. Vérifier:
   - ✅ La preview s'affiche
   - ✅ Les annonces clients sont visibles
   - ✅ Les offres affiliées sont visibles
   - ✅ Le bouton "Exporter HTML" fonctionne

---

## 🔄 TESTER LES JOBS BULLMQ

### Test 1: Lancer un worker BullMQ

```bash
# Terminal 1: Démarrer Redis (si pas déjà lancé)
redis-server

# Terminal 2: Démarrer le worker newsletter
cd server
npm run worker:newsletter

# Vous devriez voir:
# ✅ Newsletter worker started
# ✅ Processing job: <job-id>
```

### Test 2: Créer un job manuellement

```bash
# Via l'API
curl -X POST "http://localhost:4000/api/newsletters/send" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "country": "FR",
    "department": "75",
    "scheduledAt": "2026-02-03T09:00:00Z"
  }'
```

**Résultat attendu:**
- Status: 200 OK
- Job créé dans BullMQ
- Worker traite le job

### Test 3: Vérifier les jobs dans l'interface

1. Aller dans: **Admin → Newsletters → Jobs**

2. Vérifier:
   - ✅ Le job créé apparaît
   - ✅ Le statut est correct (PENDING, COMPLETED, FAILED)
   - ✅ Les items du job sont listés

### Test 4: Vérifier les logs du worker

Dans le terminal du worker, vous devriez voir:

```
📬 Newsletter Worker Started
🔄 Processing job: seed-job-fr-75
📰 Generated newsletter with 2 items
✅ Job completed successfully
```

---

## 📊 TESTER LES EXPORTS CSV/PDF

### Test 1: Export CSV des abonnés

```bash
curl -X GET "http://localhost:4000/api/newsletters/export/subscribers" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -o subscribers.csv

# Vérifier le contenu
cat subscribers.csv
```

**Attendu:**
- Fichier CSV valide
- En-têtes: email, department, country, status, subscribedAt
- Au moins 3 lignes de données

### Test 2: Export PDF d'une newsletter

```bash
# Via l'interface Admin:
# 1. Générer une preview HTML
# 2. Cliquer sur "Exporter PDF"
# 3. Télécharger le fichier

# OU via API (si disponible)
curl -X GET "http://localhost:4000/api/newsletters/export/pdf/:jobId" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -o newsletter.pdf
```

**Vérifier:**
- ✅ Le fichier PDF est généré
- ✅ Le contenu est lisible
- ✅ Les images sont incluses
- ✅ Le formatage est correct

### Test 3: Export des jobs

```bash
curl -X GET "http://localhost:4000/api/newsletters/export/jobs" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -o jobs.csv
```

---

## ✅ VÉRIFIER LE WORKFLOW COMPLET

### Checklist de Test Complet

#### Phase 1: Création de Contenu

- [ ] Se connecter en tant que client
- [ ] Créer une nouvelle annonce
- [ ] Définir les dates de début/fin
- [ ] Sélectionner le département
- [ ] Uploader une image
- [ ] Sauvegarder l'annonce

**Vérifier:** L'annonce apparaît dans le dashboard client

#### Phase 2: Modération

- [ ] Se connecter en tant qu'admin
- [ ] Aller dans **Admin → Modération**
- [ ] Voir les annonces en attente
- [ ] Approuver une annonce
- [ ] L'annonce passe en statut PUBLISHED

**Vérifier:** Le client voit son annonce publiée

#### Phase 3: Configuration Newsletter

- [ ] Aller dans **Admin → Newsletters → Configs**
- [ ] Vérifier la config FR (hebdomadaire, lundi 9h)
- [ ] Modifier si nécessaire
- [ ] Sauvegarder

**Vérifier:** La config est mise à jour

#### Phase 4: Création de Job

- [ ] Aller dans **Admin → Newsletters**
- [ ] Sélectionner département (ex: 75)
- [ ] Sélectionner pays (FR)
- [ ] Cliquer sur "Créer un job"
- [ ] Définir la date d'envoi

**Vérifier:**
- Job créé avec statut PENDING
- Items générés (annonces + affiliés)
- Preview disponible

#### Phase 5: Génération HTML

- [ ] Cliquer sur "Générer HTML"
- [ ] Attendre la génération
- [ ] Vérifier le HTML généré
- [ ] Télécharger le fichier

**Vérifier:**
- HTML généré correctement
- Styles appliqués
- Images incluses
- Liens fonctionnels

#### Phase 6: Envoi (Simulation)

- [ ] Cliquer sur "Envoyer la newsletter"
- [ ] Confirmer l'envoi
- [ ] Vérifier le statut du job

**Vérifier:**
- Job passe en statut COMPLETED
- Logs d'envoi visibles
- Abonnés marqués comme ayant reçu

#### Phase 7: Analytics

- [ ] Aller dans **Admin → Newsletters → Analytics**
- [ ] Sélectionner le job envoyé
- [ ] Voir les statistiques

**Vérifier:**
- Emails envoyés
- Taux d'ouverture
- Taux de clic
- Liste des abonnés qui ont ouvert

---

## 🔧 DÉPANNAGE

### Problème: Le seed échoue

**Solution:**
```bash
# Réinitialiser la base de données
npx prisma migrate reset --force

# Relancer le seed
npx prisma db seed
```

### Problème: Le worker ne démarre pas

**Vérifier:**
```bash
# Redis est-il lancé ?
redis-cli ping
# Réponse attendue: PONG

# Vérifier la configuration Redis
echo $REDIS_URL
```

**Solution:**
```bash
# Démarrer Redis
redis-server

# OU utiliser Docker
docker run -d -p 6379:6379 redis:alpine
```

### Problème: Pas de newsletters générées

**Vérifier:**
1. Y a-t-il des annonces publiées ?
   ```sql
   SELECT COUNT(*) FROM "Ad" WHERE status = 'PUBLISHED';
   ```

2. Les dates sont-elles correctes ?
   ```sql
   SELECT title, "startDate", "endDate" FROM "Ad";
   ```

3. Y a-t-il des abonnés ?
   ```sql
   SELECT COUNT(*) FROM "Subscriber";
   ```

**Solution:**
```bash
# Relancer le seed avec plus de données
npx prisma db seed
```

### Problème: Le HTML ne s'affiche pas correctement

**Vérifier:**
- Les images sont-elles accessibles ?
- Les liens sont-ils corrects ?
- Le CSS est-il chargé ?

**Solution:**
```bash
# Vérifier les URLs dans le HTML généré
cat newsletter-preview.html | grep -E "(src|href)"
```

### Problème: Les jobs restent en statut PENDING

**Vérifier:**
```bash
# Lister les jobs dans Redis
redis-cli
> KEYS bull:newsletter-queue:*
> LRANGE bull:newsletter-queue:waiting 0 -1
> LPOP bull:newsletter-queue:waiting
```

**Solution:**
```bash
# Redémarrer le worker
cd server
npm run worker:newsletter
```

---

## 📈 MÉTRIQUES DE SUCCÈS

### ✅ Le système fonctionne correctement si:

1. **Seed:** Toutes les données sont créées sans erreur
2. **Preview:** La newsletter se génère en < 3 secondes
3. **Jobs:** Le worker traite les jobs en < 10 secondes
4. **Exports:** Les fichiers CSV/PDF sont générés correctement
5. **Workflow:** Une annonce peut aller de la création à l'envoi en < 5 minutes

### 📊 Points de contrôle:

| Fonctionnalité | Métrique | Objectif |
|---------------|----------|----------|
| Seed | Données créées | 100% |
| Preview | Temps de génération | < 3s |
| HTML | Taille du fichier | < 500KB |
| Jobs | Temps de traitement | < 10s |
| Export CSV | Lignes exportées | = abonnés |
| Export PDF | Taille du fichier | < 1MB |

---

## 🎯 TESTS AUTOMATISÉS (Optionnel)

### Script de test complet

```bash
#!/bin/bash
# test-newsletter-workflow.sh

echo "🧪 Test du workflow Newsletter..."

# Test 1: Seed
echo "📦 Lancement du seed..."
npx prisma db seed

# Test 2: Preview
echo "📰 Test preview..."
curl -X GET "http://localhost:4000/api/newsletters/preview?department=75&country=FR" \
  -H "Authorization: Bearer $TOKEN" | jq '.items | length'

# Test 3: Job
echo "🔄 Test création job..."
curl -X POST "http://localhost:4000/api/newsletters/send" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"country":"FR","department":"75","scheduledAt":"2026-02-03T09:00:00Z"}'

echo "✅ Tests terminés !"
```

Utilisation:
```bash
chmod +x test-newsletter-workflow.sh
export TOKEN="votre-admin-token"
./test-newsletter-workflow.sh
```

---

## 📞 SUPPORT

### En cas de problème:

1. **Vérifier les logs:**
   ```bash
   # Logs du serveur
   cd server && tail -f logs/app.log

   # Logs du worker
   cd server && tail -f logs/worker.log
   ```

2. **Vérifier la base de données:**
   ```bash
   # Se connecter à PostgreSQL
   psql $DATABASE_URL

   # Vérifier les tables
   \dt
   SELECT COUNT(*) FROM "Ad";
   SELECT COUNT(*) FROM "NewsletterJob";
   ```

3. **Vérifier Redis:**
   ```bash
   redis-cli
   > INFO
   > KEYS *
   ```

---

## ✅ CHECKLIST FINALE

Avant de considérer le test comme réussi:

- [ ] Seed exécuté sans erreur
- [ ] Admin connecté
- [ ] Annonces créées et publiées
- [ ] Newsletter générée (preview)
- [ ] HTML exporté et vérifié
- [ ] Job créé et traité
- [ ] Worker fonctionnel
- [ ] Export CSV fonctionnel
- [ ] Export PDF fonctionnel
- [ ] Analytics disponibles
- [ ] Logs cohérents

**Si tout est coché → 🎉 Le workflow newsletter est 100% fonctionnel !**

---

**Date de création:** 2026-02-02
**Version:** 1.0
**Statut:** ✅ Prêt à l'emploi
