# Simulateur d'Envoi et Gestion des Dates des Annonces

**Date:** 28 janvier 2026
**Statut:** ⚠️ **PROBLÈME DÉTECTÉ - Solution proposée**

---

## 📋 Résumé Exécutif

### 🔍 Problème Identifié

Le système de génération de newsletters (simulateur + production) **NE TIENT PAS COMPTE** des dates de début et de fin des annonces (`startDate` et `endDate`).

**Conséquence:** Les annonces peuvent apparaître dans les newsletters même si elles ne sont pas encore actives ou si elles sont expirées.

---

## 1. Le Simulateur d'Envoi (Dashboard)

### 📍 Où le trouver ?

**Fichier:** `/var/www/html/LLB-v2/pages/Admin.tsx`
**Lignes:** 602-617, 1333-1400

### 🔧 Comment ça marche ?

```typescript
// Dans Admin.tsx
const generatePreview = async () => {
  setGeneratedPreview([]);
  setPreviewHtml('');
  setActionLoading(true);

  // Appel API parallèle
  const [items, htmlResult] = await Promise.all([
    apiService.newsletters.preview(previewDepartment, previewCountry),
    apiService.newsletters.previewHtml(previewDepartment, previewCountry),
  ]);

  setGeneratedPreview(items);
  setPreviewHtml(htmlResult.html.replace(/src="\/uploads\//g, `src="${API_BASE}/uploads/`));
  setActionLoading(false);
};
```

### 🌐 API Backend

**Fichier:** `/var/www/html/LLB-v2/server/src/routes/newsletters.ts`

#### Route 1: `/api/newsletters/preview` (POST)

Retourne la liste des items qui seront dans la newsletter.

```typescript
newslettersRouter.post('/preview', requireAuth, requireAdmin, async (req, res) => {
  const { departmentCode, country } = req.body;

  // ❌ PROBLÈME: Pas de filtre sur startDate/endDate
  const ads = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country: country,
      department: { contains: departmentCode },
      // ❌ Manque: startDate, endDate
    },
    take: 10,
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  return res.json(items);
});
```

#### Route 2: `/api/newsletters/preview-html` (POST)

Génère le HTML complet de la newsletter.

```typescript
newslettersRouter.post('/preview-html', requireAuth, requireAdmin, async (req, res) => {
  const { departmentCode, country } = req.body;

  // ❌ PROBLÈME: Pas de filtre sur startDate/endDate
  const ads = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country: country,
      department: { contains: departmentCode },
      // ❌ Manque: startDate, endDate
    },
    take: 10,
  });

  // Générer le HTML avec les ads
  const html = generateNewsletterHTML(job);

  return res.json({ html });
});
```

### 📱 Interface Dashboard

**Sélecteur:**
- **Pays:** France (dropdown)
- **Département:** 33 (Gironde) par défaut, modifiable
- **Bouton:** "Générer Preview"

**Affichage:**
- Liste des items (annonces + affiliations)
- Aperçu HTML en temps réel

---

## 2. Gestion des Dates des Annonces

### 🗄️ Schéma Prisma

**Fichier:** `/var/www/html/LLB-v2/prisma/schema.prisma` (lignes 43-64)

```prisma
model Ad {
  id              String           @id @default(uuid())
  userId          String
  title           String
  body            String
  department      String
  sector          String
  price           Int?
  status          AdStatus         @default(PENDING)
  clicks          Int              @default(0)
  ctr             Float            @default(0)
  imageUrl        String?
  ctaText         String?
  country         String           @default("France")
  isPremium       Boolean          @default(false)
  targetUrl       String?

  // ⚠️ Ces champs existent mais ne sont PAS utilisés !
  startDate       DateTime?
  endDate         DateTime?

  dailyClicks     Json?
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  // ...
}
```

### 📌 État Actuel du Code

#### Dans `newsletterScheduler.ts` (Lignes 230-244)

```typescript
const fillNewsletterJob = async (jobId: string, country: string, departmentCode: string) => {
  const maxSlots = 10;

  // ❌ PROBLÈME: Pas de filtre sur startDate/endDate
  const allAds = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country,
      // ❌ Manque: startDate, endDate
    },
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  // Filtrer par département uniquement
  const filteredAds = allAds.filter((ad) =>
    matchesDepartment(ad.department, departmentCode)
  );
  // ...
};
```

#### Dans `routes/newsletters.ts` (Lignes 53-64)

```typescript
// ❌ PROBLÈME: Pas de filtre sur startDate/endDate
const ads = await prisma.ad.findMany({
  where: {
    status: { in: ['PUBLISHED', 'SCHEDULED'] },
    country: payload.country,
    department: { contains: payload.departmentCode },
    // ❌ Manque: startDate, endDate
  },
  take: maxSlots,
  orderBy: [
    { isPremium: 'desc' },
    { createdAt: 'desc' },
  ],
});
```

---

## 3. ⚠️ Problème Détecté

### Ce qui ne va pas

1. **Les champs `startDate` et `endDate` existent** dans la base de données
2. **MAIS ils ne sont JAMAIS vérifiés** lors de la sélection des annonces
3. **Conséquences:**
   - Une annonce avec `startDate` futur peut apparaître dans les newsletters
   - Une annonce expirée (`endDate` passé) continue d'apparaître
   - Le simulateur montre des annonces qui ne devraient pas être là

### Exemples de problèmes

#### Cas 1: Annonce future

```javascript
// Annonce créée aujourd'hui pour le 15 février
{
  title: "Soldes d'hiver",
  startDate: "2026-02-15T09:00:00Z",  // ❌ Pas encore activé
  endDate: "2026-02-28T23:59:59Z",
  status: "PUBLISHED"
}

// PROBLÈME: Elle apparaît DANS LA NEWSLETTEUR D'AUJOURD'HUI ! 😱
```

#### Cas 2: Annonce expirée

```javascript
// Annonce de Noël
{
  title: "Cadeaux de Noël",
  startDate: "2025-12-01T00:00:00Z",
  endDate: "2025-12-25T23:59:59Z",  // ❌ Expiré depuis 1 mois
  status: "PUBLISHED"
}

// PROBLÈME: Elle apparaît TOUJOURS dans les newsletters ! 😱
```

---

## 4. ✅ Solution Proposée

### Fichier à modifier: `server/src/jobs/newsletterScheduler.ts`

**Ancien code (lignes 230-244):**
```typescript
const fillNewsletterJob = async (jobId: string, country: string, departmentCode: string) => {
  const maxSlots = 10;

  const allAds = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country,
    },
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  const filteredAds = allAds.filter((ad) =>
    matchesDepartment(ad.department, departmentCode)
  );
  // ...
};
```

**Nouveau code CORRIGÉ:**
```typescript
const fillNewsletterJob = async (jobId: string, country: string, departmentCode: string) => {
  const maxSlots = 10;
  const now = new Date();

  // ✅ SOLUTION: Ajouter les filtres de date
  const allAds = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country,
      // ✅ Vérifier que l'annonce est active
      OR: [
        // Cas 1: Pas de dates définies = toujours active
        { startDate: null, endDate: null },
        // Cas 2: Seulement startDate défini
        { startDate: { lte: now }, endDate: null },
        // Cas 3: Seulement endDate défini
        { startDate: null, endDate: { gte: now } },
        // Cas 4: Les deux dates définies (période valide)
        { startDate: { lte: now }, endDate: { gte: now } },
      ],
    },
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  const filteredAds = allAds.filter((ad) =>
    matchesDepartment(ad.department, departmentCode)
  );
  // ...
};
```

### Fichier à modifier: `server/src/routes/newsletters.ts`

**Route `/preview` (ligne 53):**
```typescript
// ✅ SOLUTION CORRIGÉE
const ads = await prisma.ad.findMany({
  where: {
    status: { in: ['PUBLISHED', 'SCHEDULED'] },
    country: payload.country,
    department: { contains: payload.departmentCode },
    // ✅ Ajouter les filtres de date
    OR: [
      { startDate: null, endDate: null },
      { startDate: { lte: new Date() }, endDate: null },
      { startDate: null, endDate: { gte: new Date() } },
      { startDate: { lte: new Date() }, endDate: { gte: new Date() } },
    ],
  },
  take: maxSlots,
  orderBy: [
    { isPremium: 'desc' },
    { createdAt: 'desc' },
  ],
});
```

**Route `/preview-html` (ligne 93):**
```typescript
// ✅ SOLUTION CORRIGÉE (même code)
const ads = await prisma.ad.findMany({
  where: {
    status: { in: ['PUBLISHED', 'SCHEDULED'] },
    country: payload.country,
    department: { contains: payload.departmentCode },
    // ✅ Ajouter les filtres de date
    OR: [
      { startDate: null, endDate: null },
      { startDate: { lte: new Date() }, endDate: null },
      { startDate: null, endDate: { gte: new Date() } },
      { startDate: { lte: new Date() }, endDate: { gte: new Date() } },
    ],
  },
  take: maxSlots,
  // ...
});
```

---

## 5. 📊 Explication de la Logique

### Cas de figure gérés

| startDate | endDate | Comportement |
|-----------|---------|--------------|
| `null` | `null` | ✅ Toujours active (annonce permanente) |
| `2026-02-01` | `null` | ✅ Active à partir du 1er février, sans fin |
| `null` | `2026-12-31` | ✅ Active jusqu'au 31 décembre |
| `2026-02-01` | `2026-02-28` | ✅ Active uniquement en février 2026 |
| `2026-03-01` | `2026-02-01` | ❌ Jamais active (incohérent) |
| `2026-02-01` | `2025-12-31` | ❌ Jamais active (incohérent) |
| Futur | Futur | ❌ Pas encore active |
| Passé | Passé | ❌ Expirée |

### Visualisation temporelle

```
Aujourd'hui: 28 janvier 2026
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━>

Annonce 1: null → null
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━> ✅ Active

Annonce 2: 01 jan → null
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━> ✅ Active

Annonce 3: null → 31 dec
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━> ✅ Active

Annonce 4: 01 jan → 31 jan
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━> ❌ Expirée

Annonce 5: 15 fév → 28 fév
                              ━━━━━━━━━━━━━━━> ❌ Pas encore active
```

---

## 6. 🧪 Tests à Effectuer

### Test 1: Annonce future

```javascript
// Créer une annonce avec startDate futur
await prisma.ad.create({
  data: {
    title: "Annonce future - Test",
    status: "PUBLISHED",
    department: "75",
    country: "FR",
    startDate: new Date("2026-12-01"),  // Dans le futur
    // ...
  }
});

// ✅ Elle ne doit PAS apparaître dans le simulateur
// ✅ Elle ne doit PAS être dans les newsletters générées
```

### Test 2: Annonce expirée

```javascript
// Créer une annonce avec endDate passé
await prisma.ad.create({
  data: {
    title: "Annonce expirée - Test",
    status: "PUBLISHED",
    department: "75",
    country: "FR",
    endDate: new Date("2025-12-31"),  // Expiré
    // ...
  }
});

// ✅ Elle ne doit PAS apparaître dans le simulateur
// ✅ Elle ne doit PAS être dans les newsletters générées
```

### Test 3: Annonce dans la période

```javascript
// Créer une annonce valide
await prisma.ad.create({
  data: {
    title: "Annonce valide - Test",
    status: "PUBLISHED",
    department: "75",
    country: "FR",
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-12-31"),
    // ...
  }
});

// ✅ Elle DOIT apparaître dans le simulateur
// ✅ Elle DOIT être dans les newsletters générées
```

---

## 7. 🚀 Plan de Correction

### Étape 1: Créer une fonction utilitaire

**Fichier:** `server/src/services/newsletterSelection.ts`

```typescript
/**
 * Vérifie si une annonce est active selon ses dates
 */
export const isAdActive = (ad: { startDate?: Date | null; endDate?: Date | null }): boolean => {
  const now = new Date();

  // Pas de dates = toujours active
  if (!ad.startDate && !ad.endDate) return true;

  // Vérifier startDate
  if (ad.startDate && ad.startDate > now) return false; // Pas encore active

  // Vérifier endDate
  if (ad.endDate && ad.endDate < now) return false; // Expirée

  return true;
};
```

### Étape 2: Appliquer dans le scheduler

**Fichier:** `server/src/jobs/newsletterScheduler.ts`

```typescript
import { isAdActive } from '../services/newsletterSelection.js';

const fillNewsletterJob = async (jobId: string, country: string, departmentCode: string) => {
  const maxSlots = 10;

  const allAds = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country,
    },
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  // ✅ Filtrer par département + dates
  const filteredAds = allAds.filter((ad) =>
    matchesDepartment(ad.department, departmentCode) && isAdActive(ad)
  );

  // ...
};
```

### Étape 3: Appliquer dans les routes API

**Fichier:** `server/src/routes/newsletters.ts`

```typescript
import { isAdActive } from '../services/newsletterSelection.js';

// Route /preview
const ads = await prisma.ad.findMany({
  where: {
    status: { in: ['PUBLISHED', 'SCHEDULED'] },
    country: payload.country,
    department: { contains: payload.departmentCode },
  },
  take: maxSlots,
});

// ✅ Filtrer par dates
const activeAds = ads.filter(isAdActive);

// Route /preview-html (même logique)
```

---

## 8. ✅ Checklist de Validation

Après avoir appliqué les corrections :

- [ ] Créer une annonce avec startDate dans le futur → ❌ Ne doit pas apparaître
- [ ] Créer une annonce avec endDate dans le passé → ❌ Ne doit pas apparaître
- [ ] Créer une annonce sans dates → ✅ Doit apparaître
- [ ] Créer une annonce avec période valide → ✅ Doit apparaître
- [ ] Tester le simulateur avec ces scénarios
- [ ] Tester la génération automatique avec ces scénarios
- [ ] Vérifier les jobs en base de données
- [ ] Mettre à jour la documentation

---

## 9. 📝 Résumé

### Problème

Le système de génération de newsletters (simulateur + production) **ne vérifie pas les dates** `startDate` et `endDate` des annonces, bien que ces champs existent dans la base de données.

### Impact

- Les annonces futures peuvent apparaître prématurément
- Les annonces expirées continuent d'apparaître
- Le simulateur ne montre pas la réalité

### Solution

Ajouter un filtre sur les dates dans :
1. `server/src/jobs/newsletterScheduler.ts` (lignes 230-244)
2. `server/src/routes/newsletters.ts` (routes `/preview` et `/preview-html`)

### Priorité

🔴 **ÉLEVÉE** - Impact direct sur la validité des newsletters envoyées aux abonnés

---

**Document créé:** 28 janvier 2026
**Auteur:** Claude Code
**Statut:** ⚠️ **Correction nécessaire recommandée**
