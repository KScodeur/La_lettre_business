# Système de Jobs Newsletter - Documentation Complète

## 📋 Vue d'ensemble

Le système de newsletter utilise **BullMQ** (avec Redis) pour gérer l'envoi asynchrone des newsletters, similaire à Laravel Horizon.

## 🔄 Workflow Complet

### 1. CRON Job (Toutes les heures)

**Fichier**: `server/src/jobs/cron.ts`

```typescript
// Exécution toutes les heures
cronInterval = setInterval(() => {
  generatePendingNewsletters();
}, 3600000); // 1 heure
```

**Ce qu'il fait :**
- Exécute `generatePendingNewsletters()` toutes les heures
- Cherche les configurations de newsletter actives dans la base
- Pour chaque configuration et chaque département, crée des jobs

### 2. Création des Jobs dans la Base de Données

**Fichier**: `server/src/jobs/newsletterScheduler.ts:183-204`

Le cron crée un `NewsletterJob` dans Prisma avec :

```typescript
{
  status: "PENDING",
  country: "FR",
  departmentCode: "75",
  scheduledAt: new Date(),
  items: [] // Rempli avec les annonces et affiliations
}
```

**Processus de création :**

1. Récupère les configs actives (`active: true`)
2. Pour chaque pays, récupère les départements (`getDepartmentsForCountry()`)
3. Pour chaque département :
   - Vérifie si un job existe déjà pour cette période
   - Compte les abonnés actifs du département
   - Crée le job seulement s'il y a des abonnés
   - Remplit le job avec les items (max 10) :
     * Annonces premium et standard du département
     * Offres d'affiliation pour compléter

### 3. Queue BullMQ (Redis)

**Fichier**: `server/src/queues/newsletterQueue.ts:22-29`

Le job est ajouté à la queue `newsletter-dispatch` :

```typescript
{
  queue: "newsletter-dispatch",
  jobId: "1b015453-0491-42b7-9b8a-51eb44de02fa",
  data: { jobId: "..." },
  opts: {
    attempts: 3,  // 3 tentatives en cas d'échec
    backoff: {
      type: "exponential",
      delay: 60000  // Délai entre les tentatives
    }
  }
}
```

### 4. Worker BullMQ (Traitement)

**Fichier**: `server/src/queues/newsletterQueue.ts:31-127`

Le worker traite le job en plusieurs étapes :

#### Étape 1: PENDING → GENERATING

```typescript
await prisma.newsletterJob.update({
  status: "GENERATING"
});
```

#### Étape 2: Génération du HTML

```typescript
const htmlContent = await buildNewsletterHtml(jobWithItems);
```

Le HTML est construit avec :
- Template du pays (FR/BE/etc.)
- Les 10 items maximum (annonces + affiliations)
- Liens de tracking et de désabonnement

#### Étape 3: Sauvegarde du Fichier HTML

```typescript
await saveNewsletterHtml(jobWithItems, htmlContent);
```

**Emplacement**: `Campagnes/{PAYS}/{DATE}/newsletter-{PAYS}-{DEPT}-{JOBID}.html`

Exemple: `Campagnes/FR/2025-02-02/newsletter-FR-75-1b015453-....html`

#### Étape 4: GENERATING → SENDING

```typescript
await prisma.newsletterJob.update({
  status: "SENDING"
});
```

#### Étape 5: Envoi aux Abonnés

```typescript
await sendNewsletterToSubscribers(newsletterJob);
```

**Ce que fait cette fonction :**
- Récupère tous les abonnés **ACTIFS** du département
- Pour chaque abonné :
  * Génère un HTML avec tracking personnalisé
  * Utilise les providers email configurés (SMTP, SendGrid, etc.)
  * Marque le succès/échec de l'envoi
  * Met à jour les statistiques

**Exemple**: Pour le département 75 (Paris) avec 56 abonnés
- 56 emails générés et envoyés individuellement
- Chaque email a des liens de tracking uniques

#### Étape 6: SENDING → SENT (ou FAILED)

```typescript
// Succès
await prisma.newsletterJob.update({
  status: "SENT",
  sentAt: new Date()
});

// Échec après 3 tentatives
await prisma.newsletterJob.update({
  status: "FAILED"
});
await sendAlertToAdmin(`Newsletter job ${jobId} failed`);
```

---

## 📊 Schéma Complet

```
┌─────────────────────────────────────────────────────────────────┐
│  CRON JOB (toutes les heures)                                  │
│  server/src/jobs/cron.ts                                       │
│  ↓                                                              │
│  generatePendingNewsletters()                                  │
└─────────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────────┐
│  NewsletterJob Scheduler                                       │
│  server/src/jobs/newsletterScheduler.ts                        │
│  ↓                                                              │
│  Pour chaque config active:                                    │
│    - Récupérer les départements du pays                        │
│    - Pour chaque département:                                  │
│      1. Vérifier si job déjà créé pour cette période          │
│      2. Compter les abonnés ACTIFS                             │
│      3. Créer NewsletterJob si abonnés > 0                     │
│      4. Remplir avec 10 items max:                             │
│         • Annonces "ALL" + départementales                     │
│         • Affiliations pour compléter                          │
└─────────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────────┐
│  Base de Données - Prisma                                      │
│  Table: NewsletterJob                                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ id: "1b015453-0491-42b7-9b8a-51eb44de02fa"               │  │
│  │ status: "PENDING"                                        │  │
│  │ country: "FR"                                            │  │
│  │ departmentCode: "75"                                      │  │
│  │ scheduledAt: "2025-02-02T09:00:00Z"                      │  │
│  │ items: [10 items max]                                    │  │
│  │   - type: "CLIENT", adId: "..."                          │  │
│  │   - type: "AFFILIATE", affiliateId: "..."                │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────────┐
│  BullMQ Queue (Redis)                                          │
│  Nom: "newsletter-dispatch"                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Job ajouté avec retry automatique                        │  │
│  │ - attempts: 3                                            │  │
│  │ - backoff: exponential                                   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────────┐
│  Worker BullMQ                                                  │
│  server/src/queues/newsletterQueue.ts                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 1. Récupère le job depuis la base                        │  │
│  │ 2. Status: PENDING → GENERATING                          │  │
│  │ 3. Génère le HTML de la newsletter                       │  │
│  │    buildNewsletterHtml(jobWithItems)                     │  │
│  │ 4. Sauvegarde le fichier HTML                            │  │
│  │    Campagnes/FR/2025-02-02/newsletter-FR-75-*.html      │  │
│  │ 5. Status: GENERATING → SENDING                          │  │
│  │ 6. Envoie à TOUS les abonnés du département              │  │
│  │    sendNewsletterToSubscribers(newsletterJob)            │  │
│  │    Pour chaque abonné ACTIF:                             │  │
│  │      - Génère HTML avec tracking unique                  │  │
│  │      - Envoie via providers email                        │  │
│  │      - Marque succès/échec                               │  │
│  │    Ex: 56 abonnés pour le 75 = 56 emails                 │  │
│  │ 7. Status: SENDING → SENT                                │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🎯 États d'un Job

| État | Description |
|------|-------------|
| `PENDING` | Job créé, en attente de traitement |
| `GENERATING` | HTML en cours de génération |
| `SENDING` | Envoi aux abonnés en cours |
| `SENT` | ✅ Envoyé avec succès |
| `FAILED` | ❌ Échoué après 3 tentatives |

---

## 📁 Fichiers HTML Générés

Les fichiers HTML sont sauvegardés dans :

```
Campagnes/
├── FR/
│   └── 2025-02-02/
│       ├── newsletter-FR-75-1b015453-....html
│       ├── newsletter-FR-13-2d957b67-....html
│       └── newsletter-FR-69-3a1486c4-....html
└── BE/
    └── 2025-02-02/
        └── newsletter-BE-...
```

**Pour surveiller en temps réel :**

```bash
# Observer les fichiers s'écrire
tail -f Campagnes/FR/$(date +%F)/newsletter-FR-75-*.html
```

---

## 🖥️ Interface Bull Board (Laravel Horizon-like)

**URL**: `https://dev3.business-newsletter.com/admin/queues`

Cette interface vous permet de voir en temps réel :
- ✅ Tous les jobs en attente, en cours, terminés, échoués
- ✅ Détails de chaque job (ID, données, tentatives)
- ✅ Statistiques de réussite/échec
- ✅ Possibilité de relancer les jobs échoués
- ✅ Logs d'erreur détaillés

---

## ⚙️ Configuration

### Fréquences de Newsletter

Dans `NewsletterConfig` en base :

| Frequency | Description | Exemple |
|-----------|-------------|---------|
| `daily` | Tous les jours | Tous les jours à 9h |
| `weekly` | Hebdomadaire | Tous les lundis à 9h |
| `monthly` | Mensuel | Le 15 de chaque mois à 9h |

### Variables d'environnement

```bash
# Redis (requis pour BullMQ)
REDIS_URL="redis://:password@localhost:6379"

# Désactiver le SMTP par défaut pour utiliser uniquement les providers de la base
# SMTP_HOST="smtp.example.com"  # Commenté = désactivé
```

---

## 🐛 Débogage

### Voir les jobs en cours

```bash
# Via PM2
pm2 logs llb2-backend

# Via Bull Board
# https://dev3.business-newsletter.com/admin/queues
```

### Erreurs courantes

| Erreur | Cause | Solution |
|--------|-------|----------|
| `EDNS smtp.example.com` | SMTP par défaut configuré | Commenter `SMTP_HOST` dans `.env` |
| `Failing to send to X subscriber(s)` | Provider email invalide | Configurer un provider valide (SendGrid, Mailgun, etc.) |
| `No active subscribers` | Aucun abonné actif dans le département | Vérifier les abonnés dans la base |
| `ReferenceError: getDepartmentsForCountry` | Import manquant | ✅ Déjà corrigé |

---

## 🔧 Maintenance

### Redémarrer le worker

```bash
pm2 restart llb2-backend
```

### Vider les queues en cas de problème

```bash
# Se connecter à Redis
redis-cli -a Ubuntu24!!

# Vider la queue newsletter-dispatch
> DEL bull:newsletter-dispatch:* bull:newsletter-dispatch:id
> DEL bull:newsletter-dispatch:stalled-check
```

---

## 📈 Statistiques

Après l'envoi, vous pouvez consulter :

- **NewsletterJob**: Statut du job, date d'envoi
- **Subscriber**: Statistiques d'envoi par abonné
- **Analytics**: Opens, clicks, conversions

---

## 🎯 Résumé

Le système de jobs newsletter :

1. ✅ **CRON** crée les jobs automatiquement toutes les heures
2. ✅ **SCHEDULER** remplit les jobs avec le bon contenu par département
3. ✅ **BullMQ** gère la queue et les retries automatiques
4. ✅ **WORKER** génère le HTML et envoie aux abonnés
5. ✅ **Bull BOARD** permet de monitorer tout en temps réel

C'est exactement comme **Laravel Horizon** mais pour BullMQ ! 🚀
