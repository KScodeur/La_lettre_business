# Analyse du projet LLB-v2 (Business Letter 2.0)

## Description

Plateforme SaaS pour la gestion publicitaire B2B locale, construite avec une architecture full-stack moderne.

---

## Architecture technique

| Composant | Technologie |
|-----------|-------------|
| **Frontend** | React 19.2.3 + Vite 6.2.0 + TypeScript 5.8.2 |
| **Styling** | Tailwind CSS + Headless UI |
| **Charts** | Recharts 3.6.0 |
| **Icons** | Lucide React 0.562.0 |
| **Backend** | Express.js 4.21.2 + TypeScript 5.8.3 |
| **ORM** | Prisma 6.16.0 |
| **Base de données** | PostgreSQL 16 |
| **Authentification** | JWT (rôles: ADMIN, ADVERTISER, GUEST) |
| **Validation** | Zod 4.1.5 |
| **Conteneurisation** | Docker + Docker Compose |

---

## Structure du projet

```
/var/www/html/LLB-v2/
├── components/          # Composants React réutilisables
├── pages/               # Pages principales de l'application
├── server/              # Backend (API Node.js/Express)
│   ├── src/
│   │   ├── routes/     # Routes API
│   │   ├── middleware/ # Middleware (authentification, sécurité)
│   │   └── db/         # Configuration Prisma
├── prisma/             # Schéma de base de données
├── i18n/               # Internationalisation
├── contexts/           # Contextes React (State Management)
└── services/           # Services métier
```

---

## Routes API principales

| Route | Description |
|-------|-------------|
| `/auth` | Authentification (login, register) |
| `/users` | Gestion utilisateurs |
| `/ads` | CRUD des annonces |
| `/packs` | Gestion des packs de crédits |
| `/checkout` | Paiements (Stripe) |
| `/admin` | Fonctionnalités admin |
| `/analytics` | Données analytiques |
| `/newsletters` | Gestion newsletters |
| `/affiliates` | Programme d'affiliation |
| `/health` | Health check |
| `/readyz` | DB connectivity check |

---

## Modèle de données

Le schéma Prisma définit :
- **Users** : Gestion des utilisateurs avec crédits, rôles, transactions
- **Ads** : Publicités avec statuts, variantes, métriques (clicks, CTR)
- **Packs & Transactions** : Système de monétisation avec crédits
- **Newsletters** : Système d'envoi d'annonces par email
- **Affiliates** : Programme d'affiliation

---

## Lancer le projet

### En développement

**1. Installer les dépendances :**
```bash
npm install
cd server && npm install && cd ..
```

**2. Configurer les variables d'environnement :**

Créer `.env` à la racine du projet :
```env
DATABASE_URL="postgresql://user:password@localhost:5432/business_letter"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="super-secret"
```

Créer `server/.env` :
```env
DATABASE_URL="postgresql://user:password@localhost:5432/business_letter"
JWT_SECRET="super-secret"
PORT=4000
CORS_ORIGIN="*"
```

**3. Démarrer les services (PostgreSQL + Redis) :**
```bash
docker-compose up -d
```

**4. Initialiser la base de données :**
```bash
npx prisma migrate dev
npx prisma db seed
```

**5. Lancer les serveurs :**

Terminal 1 - Backend :
```bash
cd server && npm run dev
```

Terminal 2 - Frontend :
```bash
npm run dev
```

### En staging (Docker)

**1. Lancer les containers :**
```bash
docker compose -f docker-compose.staging.yml up --build
```

**2. Exécuter les migrations depuis le container :**
```bash
docker exec -it business-letter-api npm run prisma:migrate
docker exec -it business-letter-api npm run prisma:seed
```

---

## Sécurité

- **Helmet** : Protection des headers HTTP
- **CORS** : Cross-Origin Resource Sharing configuré
- **Rate Limiting** : Protection contre les abus
- **Compression** : Optimisation des réponses
- **Validation Zod** : Validation des données entrantes
- **JWT** : Authentification basée sur des tokens
- **Production hardening** : Headers de sécurité renforcés

---

## Scripts disponibles

| Script | Description |
|--------|-------------|
| `npm run dev` | Lance le frontend en mode développement |
| `npm run build` | Build de production du frontend |
| `cd server && npm run dev` | Lance le backend en mode développement |
| `cd server && npm run prisma:migrate` | Exécute les migrations Prisma |
| `cd server && npm run prisma:seed` | Remplit la base de données |
| `npx prisma db seed` | Seed de la base de données |

---

## Fonctionnalités principales

- Gestion des utilisateurs avec système de crédits
- Gestion des annonces publicitaires (CRUD complet)
- Système de monétisation (packs, transactions, Stripe)
- Programme d'affiliation
- Newsletters pour l'envoi d'annonces
- Analytics et tableaux de bord
- Authentification JWT avec rôles
- Sécurité renforcée
