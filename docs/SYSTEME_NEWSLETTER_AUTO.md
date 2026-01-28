# Système de Newsletters Automatiques - Documentation Technique

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture](#architecture)
3. [Chronologie d'exécution](#chronologie-dexécution)
4. [Configuration requise](#configuration-requise)
5. [Exemple concret](#exemple-concret)
6. [Points de vigilance](#points-de-vigilance)

---

## Vue d'ensemble

### 🎯 Ce que fait le système

Le système de newsletters automatiques permet d'envoyer **des newsletters segmentées par département** à vos abonnés, de manière **totalement automatique**, selon des fréquences configurables (quotidien, hebdomadaire, mensuel).

### ✅ Fonctionnalités clés

- **Envoi automatique** : Une fois configuré, le système fonctionne 100% en autonomie
- **Segmentation par département** : Chaque département reçoit son propre contenu
- **Annonces nationales ("ALL")** : Les annonces "ALL" apparaissent dans toutes les newsletters
- **Gestion multi-pays** : Supporte plusieurs pays (France, Belgique, Suisse, etc.)
- **Système de queue** : Utilise BullMQ + Redis pour la fiabilité et la parallélisation
- **Tracking** : Ouvertures, clics, désabonnements automatiquement suivis
- **Export HTML** : Possibilité d'exporter le HTML pour usage externe

---

## Architecture

### 🏗️ Les 4 couches du système

```
┌─────────────────────────────────────────────────────────────┐
│                    1. CRON (Toutes les heures)               │
│                    "Est-ce qu'il faut créer des jobs ?"      │
│                                                              │
│  Fichier : server/src/jobs/cron.ts                          │
│  Fréquence : Toutes les heures (3600000 ms)                 │
│  Action : Vérifie si des newsletters doivent être générées  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              2. SCHEDULER (newsletterScheduler.ts)           │
│              - Vérifie les configs actives                    │
│              - Pour chaque département avec abonnés :         │
│                • Crée 1 job (NewsletterJob)                  │
│                • Remplit avec annonces "ALL" + département   │
│                • Ajoute à la queue BullMQ                    │
│                                                              │
│  Fichier : server/src/jobs/newsletterScheduler.ts           │
│  Output : 1 NewsletterJob par département                   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                 3. QUEUE BULLMQ (Redis)                      │
│                 File d'attente des jobs à envoyer            │
│                 Permet :                                      │
│                 • Parallélisation (plusieurs workers)        │
│                 • Retry automatique en cas d'échec           │
│                 • Monitoring des jobs en cours               │
│                                                              │
│  Fichier : server/src/queues/newsletterQueue.ts             │
│  Techno : BullMQ + Redis                                     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              4. WORKER (newsletterQueue.ts)                  │
│              - Récupère le job de la queue                   │
│              - Filtre les abonnés du département             │
│              - Génère le HTML                                │
│              - Envoie via SendGrid                           │
│              - Met à jour le statut (PENDING → SENDING → SENT)│
│                                                              │
│  Fichier : server/src/queues/newsletterQueue.ts             │
│  Service : server/src/services/emailService.ts              │
└─────────────────────────────────────────────────────────────┘
```

### 📁 Fichiers principaux

| Fichier | Rôle |
|---------|------|
| `server/src/index.ts` | Point d'entrée, démarre le cron et le worker |
| `server/src/jobs/cron.ts` | Timer qui exécute le scheduler toutes les heures |
| `server/src/jobs/newsletterScheduler.ts` | Crée les jobs par département |
| `server/src/queues/newsletterQueue.ts` | Gère la queue et le worker d'envoi |
| `server/src/services/emailService.ts` | Envoie les emails via SendGrid |
| `server/src/services/newsletterService.ts` | Génère le HTML des newsletters |
| `server/src/services/newsletterSelection.ts` | Sélectionne les annonces et affiliations |
| `server/src/routes/newsletters.ts` | Routes admin pour gérer les newsletters |

---

## Chronologie d'exécution

### ⏱️ Au démarrage du serveur

```bash
npm start
```

**Ce qui se passe :**

1. Le serveur Express démarre sur le port configuré
2. **Si `REDIS_URL` est configuré** → Le Worker BullMQ démarre
   - Le worker écoute la queue `newsletter-dispatch`
   - Il attend que des jobs soient ajoutés
3. Le CRON de newsletters démarre immédiatement
   - Exécute `generatePendingNewsletters()` tout de suite
   - Puis se met en attente pour la prochaine exécution (1h)

### 🔄 Toutes les heures (HH:00:00)

```
┌──────────────────────────────────────────────────────────────┐
│ ÉTAPE 1 : Le CRON se déclenche                                │
│                                                                  │
│ - Vérifie toutes les NewsletterConfig où active = true         │
│ - Pour chaque config, détermine s'il faut créer un job        │
│   selon la fréquence (daily, weekly, monthly)                 │
└──────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────────┐
│ ÉTAPE 2 : Pour chaque département (101 en France)             │
│                                                                  │
│ Pour Paris (75) :                                               │
│   1. Vérifier si un job existe déjà pour cette période         │
│      → Si oui, passer au département suivant                   │
│                                                                  │
│   2. Vérifier s'il y a des abonnés actifs dans le 75           │
│      → SELECT COUNT(*) FROM Subscriber                         │
│        WHERE status = 'ACTIVE' AND country = 'FR'              │
│        AND department = '75'                                   │
│      → Si 0 abonnés, passer au département suivant            │
│                                                                  │
│   3. Créer un job NewsletterJob                                │
│      INSERT INTO NewsletterJob (                               │
│        configId, country, departmentCode, scheduledAt,         │
│        status                                                   │
│      ) VALUES (                                                │
│        'config-fr', 'FR', '75', '2024-01-27 09:00:00',        │
│        'PENDING'                                               │
│      )                                                         │
│                                                                  │
│   4. Remplir le job avec les items (max 10)                   │
│      Priorité :                                                 │
│      1. Annonces premium "ALL" (nationales)                   │
│      2. Annonces premium du 75                                │
│      3. Annonces standard "ALL"                               │
│      4. Annonces standard du 75                               │
│      5. Affiliations (si < 10 items)                          │
│                                                                  │
│   5. Ajouter le job à la queue BullMQ                          │
│      queue.add('send-newsletter', { jobId })                  │
│                                                                  │
│ Répété pour les 100 autres départements...                     │
└──────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────────┐
│ ÉTAPE 3 : Le Worker BullMQ traite les jobs en parallèle       │
│                                                                  │
│ Le worker est un processus continu qui écoute la queue :      │
│                                                                  │
│ Pour le job du 75 :                                             │
│   1. Récupère le job depuis la queue                          │
│   2. Met le statut à "SENDING"                                 │
│   3. Récupère les abonnés du 75                                │
│      SELECT * FROM Subscriber                                  │
│      WHERE status = 'ACTIVE' AND country = 'FR'                │
│      AND department = '75'                                     │
│                                                                  │
│   4. Pour chaque abonné :                                      │
│      a. Générer le HTML de la newsletter                      │
│      b. Personnaliser avec liens trackés                       │
│      c. Envoyer via SendGrid                                   │
│      d. Incrémenter subscriber.emailsSent                     │
│                                                                  │
│   5. Met le statut à "SENT" + enregistre sentAt               │
│                                                                  │
│ (En même temps, le Worker traite les jobs du 13, 69, etc.)    │
└──────────────────────────────────────────────────────────────┘
```

### 📊 Cycle de vie d'un job

```
PENDING    → Job créé, en attente d'envoi
   ↓
SENDING   → Worker en train d'envoyer
   ↓
SENT       → ✅ Envoyé avec succès
   ↓
FAILED     → ❌ Échec (après tous les retries)
```

---

## Configuration requise

### 🔧 Variables d'environnement

**Obligatoires pour le système complet :**

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/llb_db

# Redis (pour BullMQ)
REDIS_URL=redis://localhost:6379

# SendGrid (pour l'envoi d'emails)
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Expéditeur des emails
SMTP_FROM=noreply@tondomain.com

# Assets (pour les images dans les newsletters)
PUBLIC_ASSET_BASE_URL=https://tondomain.com
```

**Optionnelles :**

```bash
# Sentry (monitoring d'erreurs)
SENTRY_DSN=https://xxxxxxxxxxxxx@sentry.io/xxxxxx

# Port du serveur
PORT=3000
```

### 💾 Configuration en base de données

#### 1. Configuration de la newsletter

```sql
-- Exemple : Newsletter hebdomadaire française, tous les lundis à 9h
INSERT INTO "NewsletterConfig" (id, country, frequency, day, time, timezone, active)
VALUES (
  'config-fr-weekly',
  'FR',
  'weekly',        -- daily, weekly, ou monthly
  'Monday',        -- Jour de la semaine (0-6 ou nom du jour)
  '09:00',         -- Heure d'envoi (HH:MM)
  'Europe/Paris',  -- Timezone
  true             -- Active ou non
);

-- Exemple : Newsletter quotidienne belge
INSERT INTO "NewsletterConfig" (id, country, frequency, day, time, timezone, active)
VALUES (
  'config-be-daily',
  'BE',
  'daily',
  NULL,            -- Pas de jour pour daily
  '08:00',
  'Europe/Brussels',
  true
);
```

#### 2. Abonnés

```sql
-- Abonnés français
INSERT INTO "Subscriber" (email, country, department, status, "unsubscribeToken")
VALUES
  ('user1@exemple.com', 'FR', '75', 'ACTIVE', 'token-unique-1'),
  ('user2@exemple.com', 'FR', '13', 'ACTIVE', 'token-unique-2'),
  ('user3@exemple.com', 'FR', '69', 'ACTIVE', 'token-unique-3');

-- Abonnés belges
INSERT INTO "Subscriber" (email, country, department, status, "unsubscribeToken")
VALUES
  ('user4@exemple.com', 'BE', 'BRU', 'ACTIVE', 'token-unique-4');
```

#### 3. Annonces clients

```sql
-- Annonce nationale (tous les départements)
INSERT INTO "Ad" (id, "userId", title, body, department, country, "isPremium", status)
VALUES (
  'ad-national-1',
  'user-123',
  'Offre nationale',
  'Cette annonce est visible dans toutes les newsletters',
  'All',            -- "All" = tous les départements
  'FR',
  true,             -- Premium
  'PUBLISHED'
);

-- Annonce départementale
INSERT INTO "Ad" (id, "userId", title, body, department, country, "isPremium", status)
VALUES (
  'ad-75-1',
  'user-456',
  'Offre parisienne',
  'Cette annonce est seulement visible dans le 75',
  '75',             -- Département 75 uniquement
  'FR',
  false,            -- Standard
  'PUBLISHED'
);

-- Annonce multi-départements
INSERT INTO "Ad" (id, "userId", title, body, department, country, "isPremium", status)
VALUES (
  'ad-multi-1',
  'user-789',
  'Offre régionale',
  'Visible dans le 75, 13 et 69',
  '75,13,69',       -- Liste de départements
  'FR',
  true,
  'PUBLISHED'
);
```

---

## Exemple concret

### 📅 Scénario : Newsletter hebdomadaire française

**Configuration :**
- Pays : France (FR)
- Fréquence : Hebdomadaire
- Jour : Lundi
- Heure : 9h00
- Timezone : Europe/Paris

**Abonnés :**
- 500 abonnés dans le département 75 (Paris)
- 300 abonnés dans le département 13 (Marseille)
- 200 abonnés dans le département 69 (Lyon)

### 🕐 Dimanche 23h59

```
Rien ne se passe.
Le cron attend la prochaine exécution (minuit).
```

### 🕑 Lundi 00h00

```
Le CRON se déclenche.

Vérification :
- Est-ce qu'un job existe déjà pour FR/weekly/Monday/09:00 ?
  → Non (première fois ou semaine différente)

Création des jobs :
- Pour le 75 : 500 abonnés actifs → CRÉER un job
- Pour le 13 : 300 abonnés actifs → CRÉER un job
- Pour le 69 : 200 abonnés actifs → CRÉER un job
- Pour les 93 autres départements : 0 abonnés → PAS de job

Résultat : 3 jobs créés et ajoutés à la queue
```

### 🕑 Lundi 00h05

```
Le CRON se déclenche à nouveau.

Vérification :
- Est-ce qu'un job existe déjà pour FR/weekly/Monday/09:00 ?
  → OUI (créé à 00h00)

Action : RIEN (pas de doublon)
```

### 🕑 Lundi 09h00

```
La configuration indique 9h00, mais le cron tourne déjà depuis minuit.
Le scheduler a créé les jobs à 00h00 donc ils sont déjà dans la queue.

Le Worker BullMQ commence à traiter les jobs :

Job du 75 (500 abonnés) :
  1. Récupérer les 500 abonnés du 75
  2. Envoyer 500 emails via SendGrid (en parallèle si possible)
  3. Mettre à jour le statut SENT
  Durée estimée : ~2-3 minutes

Job du 13 (300 abonnés) :
  1. Récupérer les 300 abonnés du 13
  2. Envoyer 300 emails
  3. Mettre à jour le statut SENT
  Durée estimée : ~1-2 minutes

Job du 69 (200 abonnés) :
  1. Récupérer les 200 abonnés du 69
  2. Envoyer 200 emails
  3. Mettre à jour le statut SENT
  Durée estimée : ~1 minute

Les 3 jobs sont traités en parallèle par le Worker.
```

### 🕑 Lundi 09h05

```
Toutes les newsletters sont envoyées !

Bilan :
- 1000 emails envoyés (500 + 300 + 200)
- 3 jobs avec le statut SENT
- Chaque abonné a reçu sa newsletter personnalisée
```

### 🕒 Lundi 10h00, 11h00, etc.

```
Le CRON continue de se déclencher toutes les heures.

À chaque fois :
- Vérification : Est-ce qu'un job existe déjà pour FR/weekly/Monday/09:00 ?
  → OUI (créé à 00h00)

Action : RIEN (pas de doublon)

Cela continue jusqu'au lundi suivant à minuit.
```

---

## Points de vigilance

### ✅ Ce qui est assuré

1. **Pas de doublons** : Le système vérifie si un job existe déjà pour la période
2. **Envoi ciblé** : Chaque abonné ne reçoit que les annonces de son département
3. **Retry automatique** : Si un envoi échoue, BullMQ réessaie automatiquement
4. **Parallélisation** : Les jobs sont traités en parallèle par le Worker
5. **Tracking** : Ouvertures, clics, désabonnements sont suivis automatiquement

### ⚠️ Limitations et prérequis

#### 1. Redis est obligatoire

```bash
# Sans REDIS_URL, les jobs sont créés mais pas envoyés
REDIS_URL=redis://localhost:6379  # OBLIGATOIRE
```

**Sans Redis :**
- Les jobs sont créés en base (statut PENDING)
- Ils ne sont jamais ajoutés à la queue
- Ils ne sont jamais envoyés
- Tu dois les envoyer manuellement via l'API

#### 2. SendGrid est obligatoire pour l'envoi

```bash
SENDGRID_API_KEY=SG.xxx  # OBLIGATOIRE
```

**Sans SendGrid :**
- Le système ne peut pas envoyer d'emails
- Les jobs passeront en statut FAILED

#### 3. Pas d'envoi sans abonnés

Si un département n'a pas d'abonnés actifs :
- Aucun job n'est créé pour ce département
- C'est normal, ça évite de créer des jobs inutiles

#### 4. Annonces "All" vs départementales

Le champ `department` dans la table `Ad` peut contenir :
- `"All"` → Annonce nationale (tous les départements)
- `"75"` → Annonce du département 75 uniquement
- `"75,13,69"` → Annonce multi-départements

Attention aux fautes de frappe !
- ❌ `"all"` (minuscule) → Ne fonctionne pas
- ✅ `"All"` (majuscule) → Fonctionne

#### 5. Performance avec beaucoup de départements

Si tu actives beaucoup de pays :
- France : 101 départements
- Belgique : 11 provinces
- Suisse : 26 cantons
- Total : ~138 jobs par exécution

**Impact :**
- Le cron peut prendre quelques secondes à s'exécuter
- La base de données doit avoir les index corrects (déjà en place)
- Le Worker BullMQ gère la charge sans problème

### 🔧 Monitoring

#### Logs importants

```bash
# Cron démarré
"Starting newsletter generation cron..."

# Vérification des configs
"Checking for pending newsletter generation..."

# Job créé
"Created newsletter job xxx for FR/75"

# Job ajouté à la queue
"Added job xxx to queue"

# Worker envoie
"Sending newsletter xxx to 500 subscribers"

# Erreur
"Newsletter job xxx failed after 3 attempts"
```

#### Métriques à surveiller

- **Nombre de jobs créés** par exécution du cron
- **Temps d'exécution** du cron (doit être < 30s)
- **Taux d'échec** des jobs (doit être < 1%)
- **Temps d'envoi** moyen par job (dépend du nombre d'abonnés)

---

## API Admin

### Routes disponibles

#### 1. Lister les jobs

```http
GET /api/newsletters/jobs?country=FR&department=75&status=SENT
```

**Réponse :**
```json
[
  {
    "id": "job-uuid",
    "country": "FR",
    "departmentCode": "75",
    "scheduledAt": "2024-01-27T09:00:00Z",
    "sentAt": "2024-01-27T09:03:00Z",
    "status": "SENT",
    "items": [...]
  }
]
```

#### 2. Récupérer le HTML d'un job

```http
GET /api/newsletters/jobs/:id/html
```

**Réponse :**
```json
{
  "html": "<!DOCTYPE html>...",
  "generatedAt": "2024-01-27T09:00:00Z",
  "isCached": true
}
```

#### 3. Exporter le HTML (usage externe)

```http
GET /api/newsletters/jobs/:id/export
```

**Réponse :** Fichier HTML téléchargeable

**Nom du fichier :** `newsletter-FR-75-2024-01-27.html`

#### 4. Envoyer manuellement une newsletter

```http
POST /api/newsletters/send
Content-Type: application/json

{
  "country": "FR",
  "departmentCode": "75"
}
```

#### 5. Prévisualiser

```http
POST /api/newsletters/preview
Content-Type: application/json

{
  "country": "FR",
  "departmentCode": "75"
}
```

---

## Dépannage

### ❌ Les newsletters ne s'envoient pas

**Vérifier :**

1. **Redis est-il démarré ?**
   ```bash
   redis-cli ping
   # Réponse attendue : PONG
   ```

2. **REDIS_URL est-elle configurée ?**
   ```bash
   echo $REDIS_URL
   # Doit retourner : redis://localhost:6379
   ```

3. **Le Worker est-il démarré ?**
   ```bash
   # Vérifier les logs au démarrage du serveur
   # Doit voir : "Newsletter worker started"
   ```

4. **Y a-t-il des abonnés actifs ?**
   ```sql
   SELECT COUNT(*) FROM "Subscriber"
   WHERE status = 'ACTIVE';
   ```

5. **Y a-t-il des configs actives ?**
   ```sql
   SELECT * FROM "NewsletterConfig"
   WHERE active = true;
   ```

### ❌ Un département ne reçoit pas sa newsletter

**Vérifier :**

1. **Y a-t-il des abonnés dans ce département ?**
   ```sql
   SELECT COUNT(*) FROM "Subscriber"
   WHERE country = 'FR' AND department = '75' AND status = 'ACTIVE';
   ```

2. **Un job a-t-il été créé ?**
   ```sql
   SELECT * FROM "NewsletterJob"
   WHERE country = 'FR' AND departmentCode = '75'
   ORDER BY "scheduledAt" DESC;
   ```

3. **Le job a-t-il été envoyé ?**
   ```sql
   -- Vérifier le statut
   -- PENDING = pas encore envoyé
   -- SENDING = en cours
   -- SENT = envoyé avec succès
   -- FAILED = échec
   ```

### ❌ Les annonces "All" n'apparaissent pas

**Vérifier :**

1. **Les annonces ont-elles bien "All" en département ?**
   ```sql
   SELECT title, department FROM "Ad"
   WHERE department LIKE '%All%';
   ```

2. **Les annonces sont-elles publiées ?**
   ```sql
   SELECT title, status FROM "Ad"
   WHERE department = 'All';
   -- Doit être : PUBLISHED ou SCHEDULED
   ```

---

## Résumé

### ✅ En production

Le système est **production-ready** et fonctionne ainsi :

1. **Tu configures** les newsletters (fréquence, jour, heure)
2. **Tu ajoutes** des abonnés
3. **Tu démarres** le serveur (`npm start`)
4. **Le système s'occupe de tout** automatiquement, toutes les heures

### 🎯 Points forts

- ✅ 100% automatique
- ✅ Segmenté par département
- ✅ Fiabilisé (retry, queue)
- ✅ Scalable (plusieurs workers)
- ✅ Multi-pays
- ✅ Tracking inclus
- ✅ Export HTML possible

### 📝 Prochaines étapes

1. **Tester** avec quelques départements
2. **Surveiller** les premiers envois automatiques
3. **Ajuster** les fréquences si nécessaire
4. **Configurer** d'autres pays si besoin

---

**Pour toute question :** Consultez la documentation technique ou contactez l'équipe de développement.

