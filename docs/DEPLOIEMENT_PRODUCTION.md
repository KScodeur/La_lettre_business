# Déploiement en Production - Système de Newsletters

**Date:** 28 janvier 2026

## 🔥 Point Important: PAS de crontab nécessaire !

Le système utilise un **CRON interne en JavaScript** qui tourne directement dans le processus Node.js. **RIEN à configurer dans le crontab du serveur !**

## 🏗️ Architecture en Production

### Comment ça fonctionne ?

```
┌─────────────────────────────────────────────────────────────┐
│                    1. Démarrage du serveur                   │
│                                                              │
│  $ cd server && npm start                                   │
│  ou                                                          │
│  $ pm2 start dist/index.js --name business-newsletter       │
│                                                              │
│  Le serveur démarre et:                                      │
│  • Démarre l'API Express (port 4000)                         │
│  • Démarre le CRON interne (toutes les heures)               │
│  • Démarre le Worker BullMQ (si Redis configuré)             │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              2. CRON Interne (server/src/jobs/cron.ts)       │
│                                                              │
│  Démarrage automatique dans index.ts:                       │
│  import { startNewsletterCron } from "./jobs/cron.js";      │
│  startNewsletterCron();                                     │
│                                                              │
│  Ce que fait le CRON:                                       │
│  • S'exécute immédiatement au démarrage                     │
│  • Puis toutes les heures (setInterval 3600000ms)           │
│  • Appelle generatePendingNewsletters()                     │
│                                                              │
│  AUCUNE configuration externe nécessaire !                   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│         3. Scheduler (newsletterScheduler.ts)               │
│                                                              │
│  generatePendingNewsletters():                              │
│  1. Vérifie les NewsletterConfig où active = true          │
│  2. Pour chaque département avec abonnés:                  │
│     - Vérifie si un job existe déjà pour la période        │
│     - Si non: crée un nouveau NewsletterJob                │
│     - Ajoute les annonces au job (max 10)                  │
│     - Génère le HTML                                       │
│     - Met le statut à READY_TO_SEND                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              4. Worker BullMQ (newsletterQueue.ts)          │
│                                                              │
│  Démarrage automatique dans index.ts:                       │
│  if (config.REDIS_URL) {                                    │
│    const { worker, connection } = createNewsletterWorker();│
│  }                                                          │
│                                                              │
│  Ce que fait le Worker:                                    │
│  • Écoute la queue BullMQ en permanence                    │
│  • Traite les jobs avec statut READY_TO_SEND               │
│  • Envoie les emails via SendGrid                          │
│  • Met le statut à SENT                                    │
│                                                              │
│  Nécessite: Redis actif + SendGrid configuré               │
└─────────────────────────────────────────────────────────────┘
```

## 📦 Déploiement pas à pas

### 1. Prérequis

**Base de données:**
```bash
# PostgreSQL
# Déjà configuré dans .env:
DATABASE_URL="postgresql://llb_prisma:llb_prisma_2026!@localhost:5432/llb_prisma_db"
```

**Redis (pour BullMQ):**
```bash
# Installer Redis
sudo apt-get install redis-server

# Démarrer Redis
sudo systemctl start redis
sudo systemctl enable redis

# Vérifier
redis-cli ping
# Doit répondre: PONG
```

**Configuration dans `.env`:**
```bash
REDIS_URL="redis://:Ubuntu24!!@localhost:6379"
```

### 2. Build du serveur

```bash
# Aller dans le dossier server
cd /var/www/html/LLB-v2/server

# Installer les dépendances
npm install

# Builder le TypeScript
npm run build

# Vérifier que le dossier dist/ est créé
ls -la dist/
```

### 3. Configurer les NewsletterConfigs

Créer les configurations en base de données:

```sql
-- Newsletter quotidienne française
INSERT INTO "NewsletterConfig" (id, country, frequency, day, time, timezone, active)
VALUES (
  'prod-fr-daily',
  'FR',
  'daily',
  NULL,
  '09:00',
  'Europe/Paris',
  true
);

-- Newsletter hebdomadaire belge
INSERT INTO "NewsletterConfig" (id, country, frequency, day, time, timezone, active)
VALUES (
  'prod-be-weekly',
  'BE',
  'weekly',
  'Monday',
  '08:00',
  'Europe/Brussels',
  true
);
```

Ou via l'API admin (si disponible).

### 4. Démarrer le serveur

#### Option A: Simple (pour tester)

```bash
cd /var/www/html/LLB-v2/server
npm start
```

**Logs que vous devez voir:**
```
Server listening on port 4000
Starting newsletter generation cron...
Newsletter cron started - runs every hour
Newsletter worker started
```

#### Option B: Avec PM2 (recommandé pour la production)

```bash
# Installer PM2 globalement
npm install -g pm2

# Démarrer avec PM2
cd /var/www/html/LLB-v2/server
pm2 start dist/index.js --name business-newsletter

# Sauvegarder la configuration PM2
pm2 save

# Configurer PM2 pour démarrer au boot
pm2 startup
# Suivre les instructions affichées
```

**Commandes PM2 utiles:**
```bash
# Voir les processus
pm2 list

# Voir les logs en temps réel
pm2 logs business-newsletter

# Redémarrer
pm2 restart business-newsletter

# Arrêter
pm2 stop business-newsletter

# Supprimer
pm2 delete business-newsletter

# Monitoring
pm2 monit
```

### 5. Vérifier que tout fonctionne

```bash
# Vérifier les logs
pm2 logs business-newsletter --lines 50

# Vous devriez voir:
# - "Starting newsletter generation cron..."
# - "Newsletter cron started - runs every hour"
# - "Running scheduled newsletter generation..."
# - "Created newsletter job xxx for FR/75"
# - "Newsletter worker started"
```

## ⚙️ Configuration de Production

### Variables d'environnement requises

Dans `/var/www/html/LLB-v2/server/.env`:

```bash
# Database
DATABASE_URL="postgresql://llb_prisma:llb_prisma_2026!@localhost:5432/llb_prisma_db"

# Redis (OBLIGATOIRE pour le Worker)
REDIS_URL="redis://:password@localhost:6379"

# SendGrid (OBLIGATOIRE pour l'envoi d'emails)
SENDGRID_API_KEY="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

# Serveur
PORT=4000
NODE_ENV=production
LOG_LEVEL=info

# Email
SMTP_FROM="noreply@business-newsletter.com"
```

### Fichier de configuration PM2 (optionnel)

Créer `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'business-newsletter',
    script: './dist/index.js',
    cwd: '/var/www/html/LLB-v2/server',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 4000
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_file: './logs/pm2-combined.log',
    time: true
  }]
};
```

Utiliser avec:
```bash
pm2 start ecosystem.config.js
```

## 🔄 Fonctionnement du CRON Interne

### Le code (server/src/jobs/cron.ts)

```typescript
export const startNewsletterCron = () => {
  // Exécuter immédiatement au démarrage
  generatePendingNewsletters();

  // Puis exécuter toutes les heures
  cronInterval = setInterval(() => {
    generatePendingNewsletters();
  }, 3600000); // 1 heure = 3600000 ms

  logger.info("Newsletter cron started - runs every hour");
};
```

### Avantages du CRON interne

✅ **Pas de configuration externe**: Rien à mettre dans crontab
✅ **Portabilité**: Fonctionne sur tous les systèmes (Linux, Mac, Windows)
✅ **Facile à debugger**: Les logs sont avec les autres logs du serveur
✅ **Gestion du cycle de vie**: S'arrête proprement quand le serveur s'arrête
✅ **Pas de problèmes de permissions**: Pas besoin de sudo/root

### Le cycle complet

```
Démarrage du serveur (npm start ou pm2 start)
    ↓
Index.ts appelle startNewsletterCron()
    ↓
Le CRON s'exécute IMMÉDIATEMENT
    ↓
Puis toutes les heures (00:00, 01:00, 02:00, ...)
    ↓
Pour chaque exécution:
    1. Vérifier les configs actives
    2. Créer les jobs si nécessaire
    3. Générer le HTML
    4. Ajouter à la queue BullMQ
    ↓
Worker BullMQ traite les jobs
    ↓
Envoi via SendGrid
```

## 📊 Monitoring en Production

### Vérifier que les newsletters sont envoyées

```bash
# Voir les jobs créés aujourd'hui
npx tsx -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const today = new Date();
today.setHours(0,0,0,0);
prisma.newsletterJob.findMany({
  where: { scheduledAt: { gte: today } },
  orderBy: { scheduledAt: 'desc' }
}).then(jobs => {
  console.table(jobs.map(j => ({
    id: j.id.substring(0,8),
    dept: j.departmentCode,
    status: j.status,
    scheduled: j.scheduledAt
  })));
}).finally(() => prisma.\$disconnect());
"
```

### Logs à surveiller

```bash
# Avec PM2
pm2 logs business-newsletter

# Filtres utiles
pm2 logs business-newsletter | grep "newsletter"
pm2 logs business-newsletter | grep "ERROR"
pm2 logs business-newsletter | grep "SENT"
```

### Alertes recommandées

- Worker qui ne tourne plus
- Jobs en échec (FAILED)
- Plus d'envoi depuis X heures
- Erreurs SendGrid (quota dépassé, clé invalide)

## 🚨 Dépannage

### Le CRON ne s'exécute pas

**Vérifier:**
```bash
# Les logs doivent montrer:
pm2 logs business-newsletter | grep "cron"

# Vous devez voir:
# "Starting newsletter generation cron..."
# "Newsletter cron started - runs every hour"
# "Running scheduled newsletter generation..."
```

### Les jobs ne sont pas créés

**Vérifier:**
```bash
# Y a-t-il des configs actives ?
npx tsx -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
prisma.newsletterConfig.count({ where: { active: true } })
  .then(c => console.log('Configs actives:', c))
  .finally(() => prisma.\$disconnect());
"

# Y a-t-il des abonnés ?
npx tsx -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
prisma.subscriber.count({ where: { status: 'ACTIVE' } })
  .then(c => console.log('Abonnés actifs:', c))
  .finally(() => prisma.\$disconnect());
"
```

### Les emails ne partent pas

**Vérifier:**
```bash
# Redis est-il actif ?
redis-cli ping
# Doit répondre: PONG

# La clé SendGrid est-elle configurée ?
grep SENDGRID_API_KEY .env

# Le Worker est-il démarré ?
pm2 logs business-newsletter | grep "worker"
```

## ✅ Checklist de mise en production

- [ ] PostgreSQL configuré et accessible
- [ ] Redis installé et démarré
- [ ] Variables d'environnement configurées (.env)
- [ ] `npm run build` exécuté
- [ ] NewsletterConfigs créées en base
- [ ] Abonnés actifs en base
- [ ] Annonces publiées en base
- [ ] `pm2 start` exécuté
- [ ] `pm2 save` exécuté
- [ ] `pm2 startup` configuré
- [ ] Logs vérifiés (CRON + Worker)
- [ ] Premier envoi testé manuellement
- [ ] Monitoring configuré

## 📝 Résumé

### RAPPEL: PAS DE CRONTAB !

Le CRON est **interne au serveur Node.js**. Il démarre automatiquement quand vous lancez:

```bash
npm start
# ou
pm2 start dist/index.js
```

### Ce qui se passe automatiquement:

1. **Au démarrage du serveur:**
   - API Express démarre (port 4000)
   - CRON interne démarre (exécution immédiate + toutes les heures)
   - Worker BullMQ démarre (si Redis configuré)

2. **Toutes les heures:**
   - CRON vérifie les configs actives
   - Crée les jobs par département
   - Génère le HTML
   - Ajoute à la queue BullMQ

3. **En continu:**
   - Worker BullMQ traite la queue
   - Envoie les emails via SendGrid
   - Met à jour les statuts

### Avantages de cette architecture:

- ✅ **Déploiement simple**: Un seul `npm start` ou `pm2 start`
- ✅ **Pas de configuration système**: Rien dans crontab
- ✅ **Facile à scaler**: Plusieurs workers possibles
- ✅ **Logs centralisés**: Tout dans pm2 logs
- ✅ **Gestion du cycle de vie**: Arrêt/Redémarrage propre

---

**Documentation créée:** 28 janvier 2026
**Auteur:** Claude Code
