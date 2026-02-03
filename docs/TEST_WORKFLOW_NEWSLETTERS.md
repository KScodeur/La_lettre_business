# Tests de workflow newsletter

Ce document explique comment recharger la base avec des données de clients / annonces, lancer la génération des jobs, forcer le traitement et vérifier que les fichiers exportés sont bien créés.

## 1. Préparer l’environnement

1. Installer les dépendances (racine + API) :
   ```bash
   npm install
   cd server
   npm install
   cd ..
   ```
2. Vérifier que les variables d’environnement nécessaires existent (`DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `SMTP_HOST/PORT` si vous voulez tester un vrai provider). En mode local, la configuration attend :
   - `REDIS_URL` pour lancer les queues BullMQ (sinon les jobs seront créés mais pas traités).
   - `NEWSLETTER_TEST_RECIPIENTS` n’est pas nécessaire : le worker utilise les abonnés en base avec `status=ACTIVE`.

## 2. Lancer les seeds dédiées

Utiliser le script Prisma qui construit :

- un admin et deux annonceurs crédités
- plusieurs annonces (PUBLISHED, SCHEDULED, territorialisées)
- des abonnés pour les départements 75/13/69
- une configuration FR hebdomadaire, un template actif et des offres d’affiliation
- un job d’exemple (`seed-job-fr-75`) avec quelques items

```bash
cd server
npm run seed
```

> Le fichier `prisma/seed.ts` contient toute la logique, vous pouvez l’exécuter plusieurs fois : il upsert les entités clés.

## 3. Valider les données générées

- Ouvrir `npx prisma studio --schema ../prisma/schema.prisma` ou une requête SQL pour vérifier que `users`, `ads`, `subscribers`, `newsletterConfig`, `newsletterTemplate`, `affiliateOffer` et `newsletterJob` existent.
- Exemple de vérification rapide pour les ads actives :
  ```sql
  SELECT title, department, status, startDate, endDate
  FROM "Ad"
  WHERE country = 'FR'
  ORDER BY createdAt DESC;
  ```
- Vérifier que `newsletterJob` contient `seed-job-fr-75` avec `status = 'PENDING'` et au moins deux `newsletterItem`.

## 4. Génération automatique des jobs

1. Lancer le serveur API (le cron incrémente les jobs immédiatement et toutes les heures) :
   ```bash
   cd server
   npm run dev
   ```
2. Vérifier dans les logs que `generatePendingNewsletters` détecte la config FR et que des jobs sont créés pour chaque département avec des abonnés (départements 75, 13, 69).
3. Vous pouvez aussi lancer le script ciblé pour reproduire la création de jobs :
   ```bash
   tsx server/test-newsletter-generation.ts
   ```
   Il crée un job par département avec abonnés en base et affiche le résumé.
4. Les jobs sont persistés dans `newsletterJob`; la colonne `status` passe de `PENDING` -> `GENERATING` -> `SENDING` -> `SENT` pendant le traitement.

## 5. Traitement des jobs & vérification des fichiers exportés

1. Assurez-vous que `REDIS_URL` est défini, puis laissez tourner le worker ou lancez-le manuellement :
   ```bash
   cd server
   npm run dev
   ```
   ou en production (build) :
   ```bash
   npm run build
   npm run start
   ```
2. Le worker `newsletterQueue` récupère les jobs et :
   - génère le HTML via `newsletterService.buildNewsletterHtml`
   - sauvegarde l’HTML dans `Campagnes/{Pays}/{YYYY-MM-DD}/newsletter-{pays}-{dept}-{date}.html`
3. Vous pouvez forcer le traitement d’un job et générer le fichier localement avec le script :
   ```bash
   tsx server/test-complete-system.ts
   ```
   Il recrée un job (si nécessaire), génère le HTML, l’écrit sous `/tmp` et marque le job comme `SENT`.
4. Vérifier le dossier des campagnes :
   ```bash
   ls Campagnes/FR/$(date +%F)
   ```
   Le fichier doit ressembler à `newsletter-FR-75-2026-02-02.html` (la date suit le `scheduledAt`).

## 6. Points de vigilance / tests complémentaires

- Le job `seed-job-fr-75` sert de point de départ : vérifiez que ses items correspondent aux annonces `status=PUBLISHED` / `department=75` ou `All`.
- Pour voir la file BullMQ, ouvrez `http://localhost:PORT/admin/queues` (le router est conditionné à `REDIS_URL`).
- Les fichiers exportés se trouvent sous `Campagnes/FR` : listez ce dossier (`ls Campagnes/FR`) ou servez-vous de votre explorateur pour valider les fichiers fraîchement générés.
- Pour simuler davantage de jobs, augmentez le nombre d’abonnés (`subscriber`), puis relancez le cron ou le script de génération.
- Les emails ne sont pas envoyés parce que l’adapter par défaut est `EXPORT_ONLY` (lorsqu’aucun provider SMTP/SendGrid n’est configuré). Vous pouvez activer un vrai provider en renseignant `SMTP_HOST`, `SMTP_PORT`, etc.

## Résumé rapide

- `npm run seed` (depuis `server/`) pour initier les données.
- `npm run dev` (API + worker via `REDIS_URL`) pour générer les jobs.
- `tsx server/test-newsletter-generation.ts` pour vérifier la création et `tsx server/test-complete-system.ts` pour forcer le traitement et la sauvegarde de fichiers.
- Vérifier `newsletterJob`, `newsletterItem`, les dossiers `Campagnes/FR/<date>` et éventuellement la file BullMQ via l’interface `/admin/queues`.

> **Astuce** : gardez un terminal qui observe `tail -f Campagnes/FR/$(date +%F)/newsletter-FR-75-*.html` pour voir les fichiers s’écrire au moment où le worker traite un job.
