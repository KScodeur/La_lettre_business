# Guide de Déploiement - Système de Newsletters Automatique

**Projet** : LLB-v2 (Business Letter 2.0)
**Date** : 27 Janvier 2026
**Version** : 1.0

---

## Table des Matières

1. [Prérequis](#1-prérequis)
2. [Configuration de Redis](#2-configuration-de-redis)
3. [Configuration de SMTP](#3-configuration-de-smtp)
4. [Configuration des Newsletters](#4-configuration-des-newsletters)
5. [Tests](#5-tests)
6. [Monitoring](#6-monitoring)
7. [Déploiement en Production](#7-déploiement-en-production)
8. [Résolution de Problèmes](#8-résolution-de-problèmes)

---

## 1. Prérequis

### 1.1 Infrastructure Requise

| Composant | Utilisation | Alternative |
|-----------|-------------|-------------|
| **PostgreSQL** | Base de données | - |
| **Redis** | Queue BullMQ pour newsletters | Redis Cloud (gratuit) |
| **SMTP** | Envoi d'emails | Mailgun, SendGrid, Brevo |

### 1.2 Installation Locale

```bash
# Cloner le repo
git clone <repo-url>
cd LLB-v2

# Installer les dépendances backend
cd server
npm install

# Installer les dépendances frontend
cd ..
npm install
```

---

## 2. Configuration de Redis

### 2.1 Option 1 : Redis Local (Développement)

#### Ubuntu/Debian
```bash
sudo apt-get update
sudo apt-get install redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

#### macOS
```bash
brew install redis
brew services start redis
```

#### Vérifier que Redis fonctionne
```bash
redis-cli ping
# Doit répondre: PONG
```

#### Configuration .env
```bash
REDIS_URL="redis://localhost:6379"
```

### 2.2 Option 2 : Docker (Recommandé pour dev)

```bash
# Lancer Redis en Docker
docker run -d \
  --name llb-redis \
  -p 6379:6379 \
  redis:7-alpine

# Vérifier
docker ps | grep llb-redis
```

### 2.3 Option 3 : Redis Cloud (Production)

1. Créer un compte gratuit : https://redis.com/try-free/
2. Créer une nouvelle database
3. Copier l'URL de connexion
4. Configuration .env :
```bash
REDIS_URL="rediss://default:password@host:port"
```

---

## 3. Configuration de SMTP

### 3.1 Option 1 : Brevo (Gratuit jusqu'à 300 emails/jour)

**Recommandé pour commencer - gratuit et simple**

1. Créer un compte : https://www.brevo.com/
2. Aller dans SMTP & API > Clés SMTP
3. Créer une nouvelle clé SMTP
4. Configuration .env :
```bash
SMTP_HOST="smtp-relay.brevo.com"
SMTP_PORT=587
SMTP_USER="your-email@domain.com"
SMTP_PASS="your-smtp-key"
SMTP_FROM="Business Letter <noreply@yourdomain.com>"
NEWSLETTER_TEST_RECIPIENTS="your-test-email@gmail.com"
```

### 3.2 Option 2 : Mailgun (Payant)

1. Créer un compte : https://www.mailgun.com/
2. Configuration .env :
```bash
SMTP_HOST="smtp.mailgun.org"
SMTP_PORT=587
SMTP_USER="postmaster@yourdomain.mailgun.org"
SMTP_PASS="your-mailgun-smtp-password"
SMTP_FROM="Business Letter <noreply@yourdomain.com>"
```

### 3.3 Option 3 : SendGrid (Payant)

1. Créer un compte : https://sendgrid.com/
2. Créer une API Key avec permissions "Mail Send"
3. Configuration .env :
```bash
SMTP_HOST="smtp.sendgrid.net"
SMTP_PORT=587
SMTP_USER="apikey"
SMTP_PASS="your-sendgrid-api-key"
SMTP_FROM="noreply@yourdomain.com"
```

### 3.4 Test SMTP

```bash
# Depuis le dossier server
cd server

# Créer un fichier test-smtp.cjs
cat > test-smtp.cjs << 'EOF'
import nodemailer from 'nodemailer';
import { config } from './src/config.js';

const transporter = nodemailer.createTransport({
  host: config.SMTP_HOST,
  port: config.SMTP_PORT,
  secure: false,
  auth: {
    user: config.SMTP_USER,
    pass: config.SMTP_PASS,
  },
});

transporter.sendMail({
  from: config.SMTP_FROM,
  to: "test@example.com",
  subject: "Test SMTP",
  text: "If you receive this, SMTP is configured!",
})
  .then(() => console.log("✅ Email sent successfully"))
  .catch((err) => console.error("❌ Error:", err));
EOF

# Exécuter le test
node test-smtp.cjs
```

---

## 4. Configuration des Newsletters

### 4.1 Créer une Configuration Newsletter

Via **Prisma Studio** :
```bash
cd server
npm run prisma:studio
```

Puis :
1. Aller dans le modèle `NewsletterConfig`
2. Créer une nouvelle entrée :
   - `country`: "France"
   - `frequency`: "weekly" ou "monthly"
   - `day*: "Monday" (pour weekly) ou "1" (pour monthly, 1er du mois)
   - `time`: "09:00"
   - `timezone`: "Europe/Paris"
   - `active`: true

### 4.2 Créer des Annonces de Test

#### Annonces Clients (via UI)
1. Aller sur http://localhost:5173/create-ad
2. Créer quelques annonces avec différents départements
3. Les publier (status: PUBLISHED)

#### Affiliations (via Admin)
1. Aller sur http://localhost:5173/admin?tab=newsletters
2. Cliquer sur le bouton "+" pour créer une affiliation
3. Remplir avec :
   - Title: "Offre Spéciale Test"
   - Departments: ["All"] ou ["33", "75"]
   - Priority: 1-5
   - Active: true

---

## 5. Tests

### 5.1 Test de Génération de Newsletter

```bash
cd server

# Lancer le script de test
node scripts/test-newsletter-generation.cjs
```

**Résultat attendu** :
```
🚀 Starting newsletter generation test...

📋 Checking newsletter configurations...
   Found 1 active configuration(s)
   - France: weekly on Monday at 09:00

🔄 Generating pending newsletters...

📊 Checking created jobs...
   Found 1 newly created job(s)

   Job: <uuid>
   Country: France
   Status: PENDING
   Items: 960  # 96 départements × 10 items
   Scheduled: 2026-01-27T10:00:00.000Z

✅ Newsletter generation test completed successfully!
```

### 5.2 Test d'Envoi de Newsletter

```bash
# Démarrer le serveur (avec Redis configuré)
cd server
npm run dev

# Le worker BullMQ va automatiquement :
# 1. Prendre les jobs PENDING dans la queue
# 2. Générer le HTML
# 3. Envoyer l'email aux destinataires configurés
# 4. Marquer le job comme SENT
```

**Vérifier les logs** :
```bash
# Les logs devraient montrer :
# [INFO] Processing newsletter job <uuid>
# [INFO] Sending newsletter to test@example.com
# [INFO] Newsletter sent successfully
```

### 5.3 Vérifier dans la Base de Données

```bash
npm run prisma:studio
```

Aller dans :
- `NewsletterJob` : Vérifier le status (PENDING → SENDING → SENT)
- `NewsletterItem` : Vérifier les items créés (CLIENT/AFFILIATE)
- `AffiliateOffer` : Vérifier `servedCount` et `lastServedAt`

---

## 6. Monitoring

### 6.1 Logs Structurés

Les logs sont gérés par **Pino** :

```bash
# En développement (logs jolis)
LOG_LEVEL=debug npm run dev

# En production (logs JSON)
LOG_LEVEL=info npm start
```

### 6.2 Dashboard Admin

Aller sur : http://localhost:5173/admin?tab=newsletters

Le dashboard montre :
- **Taux de Remplissage** : Pourcentage de slots occupés par département
- **Newsletters Config** : Configurations actives
- **Affiliations** : Offres de remplissage disponibles
- **Preview** : Générer un aperçu HTML pour un département

### 6.3 Surveillance des Jobs

Via **Prisma Studio** :
```bash
npm run prisma:studio
```

Requêtes utiles :
```sql
-- Jobs en échec
SELECT * FROM "NewsletterJob" WHERE status = 'FAILED';

-- Jobs envoyés avec leurs items
SELECT j.*, COUNT(i.id) as item_count
FROM "NewsletterJob" j
LEFT JOIN "NewsletterItem" i ON i."jobId" = j.id
GROUP BY j.id
ORDER BY j."createdAt" DESC;

-- Affiliations les plus utilisées
SELECT *, "servedCount"
FROM "AffiliateOffer"
ORDER BY "servedCount" DESC
LIMIT 10;
```

---

## 7. Déploiement en Production

### 7.1 Checklist Pré-Déploiement

- [ ] Redis configuré et accessible
- [ ] SMTP configuré et testé
- [ ] `NEWSLETTER_TEST_RECIPIENTS` configuré
- [ ] Au moins une `NewsletterConfig` créée
- [ ] Des annonces de test créées (clients + affiliations)
- [ ] Le script de test exécuté avec succès

### 7.2 Configuration Production

```bash
# .env.production
NODE_ENV=production
LOG_LEVEL=info
COOKIE_SECURE=true
REDIS_URL="rediss://..."  # Utiliser SSL en prod
```

### 7.3 Démarrage en Production

```bash
# Build le backend
cd server
npm run build

# Démarrer avec PM2 (recommandé)
npm install -g pm2
pm2 start dist/index.js --name llb-api

# Ou avec Docker
docker build -t llb-api .
docker run -d -p 4000:4000 --name llb-api llb-api
```

### 7.4 Vérification Production

```bash
# Vérifier que le cron tourne
pm2 logs llb-api | grep "Newsletter cron started"

# Vérifier que le worker BullMQ tourne
pm2 logs llb-api | grep "Worker created"

# Vérifier les jobs générés
node scripts/test-newsletter-generation.cjs
```

---

## 8. Résolution de Problèmes

### 8.1 Problème : Les newsletters ne sont pas envoyées

**Symptôme** : Jobs créés mais restent en status PENDING

**Causes possibles** :

1. **Redis non configuré**
   ```bash
   # Vérifier
   echo $REDIS_URL

   # Solution : Configurer REDIS_URL dans .env
   REDIS_URL="redis://localhost:6379"
   ```

2. **Worker non démarré**
   ```bash
   # Vérifier dans les logs
   pm2 logs | grep "Worker"

   # Solution : Le worker démarre automatiquement si REDIS_URL est configuré
   ```

3. **SMTP non configuré**
   ```bash
   # Vérifier
   echo $SMTP_HOST

   # Solution : Configurer SMTP dans .env
   SMTP_HOST="smtp-relay.brevo.com"
   SMTP_USER="..."
   SMTP_PASS="..."
   ```

### 8.2 Problème : Erreur d'envoi SMTP

**Symptôme** : Status FAILED dans NewsletterJob

**Solutions** :

```bash
# 1. Vérifier les identifiants SMTP
# 2. Vérifier que le port n'est pas bloqué (telnet smtp.host.com 587)
# 3. Vérifier les quotas d'envoi (Brevo: 300/jour, Mailgun: payant)
```

### 8.3 Problème : Trop de items créés (ex: 960 au lieu de 10)

**Symptôme** : Un job a des milliers d'items

**Cause** : Le scheduler crée des items pour TOUS les départements (96 en France)

**Solution** : C'est normal ! Chaque département a ses 10 items.
- Si vous voulez une newsletter par département : 960 items = OK
- Si vous voulez une newsletter globale : Modifier `newsletterScheduler.ts`

### 8.4 Problème : Pas d'items dans la newsletter

**Symptôme** : NewsletterItem vide (0 items)

**Causes possibles** :

1. **Pas d'annonces publiées**
   ```sql
   -- Vérifier
   SELECT COUNT(*) FROM "Ad" WHERE status = 'PUBLISHED';

   -- Solution : Publier des annonces
   ```

2. **Departments ne matchent pas**
   ```bash
   # Vérifier que les annonces ont des départements valides
   SELECT DISTINCT department FROM "Ad" WHERE status = 'PUBLISHED';
   ```

3. **Pas d'affiliations**
   ```bash
   # Solution : Créer des affiliations dans l'admin
   ```

---

## 9. Prochaines Étapes

### 9.1 Personnalisation du Template

Modifier `server/src/services/newsletterService.ts` :
```typescript
export const buildNewsletterHtml = (job: NewsletterJobWithItems) => {
  // Personnaliser le HTML ici
};
```

### 9.2 Ajouter des Destinataires Réels

Actuellement, `NEWSLETTER_TEST_RECIPIENTS` est utilisé.

Pour ajouter une vraie liste d'abonnés :
1. Créer un modèle `Subscriber` dans Prisma
2. Modifier `newsletterService.ts` pour récupérer les abonnés
3. Implémenter unsubscribe/opt-out

### 9.3 Monitoring Avancé

- Ajouter Sentry pour les erreurs
- Créer des alertes sur les jobs FAILED
- Dashboard Grafana pour visualiser les métriques

---

## 10. Support

**Documentation** : `PLAN_FAISSABILITE_ANNONCES.md`
**Issues** : GitHub Issues
**Logs** : `pm2 logs llb-api` ou `journalctl -u llb-api`

---

*Document créé le 27 Janvier 2026 - Projet LLB-v2*
