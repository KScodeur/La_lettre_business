# 📁 Système de Sauvegarde Automatique des Newsletters

**Date d'implémentation :** 2026-01-29
**Statut :** ✅ IMPLEMENTÉ

---

## 📋 Vue d'ensemble

Les newsletters envoyées sont **automatiquement sauvegardées** en fichiers HTML avec une structure de dossiers organisée par pays et par date.

---

## 🏗️ Structure des Dossiers

```
/Campagnes/
  ├── France/
  │   ├── 2026-01-29/
  │   │   ├── newsletter-France-75-2026-01-29.html
  │   │   ├── newsletter-France-13-2026-01-29.html
  │   │   └── newsletter-France-69-2026-01-29.html
  │   └── 2026-01-30/
  │       └── newsletter-France-75-2026-01-30.html
  ├── Belgique/
  │   └── 2026-01-29/
  │       └── newsletter-Belgique-BRU-2026-01-29.html
  └── Suisse/
      └── 2026-01-29/
          └── newsletter-Suisse-GE-2026-01-29.html
```

### Format du nom de fichier

```
newsletter-{pays}-{dept}-{timestamp}.html
```

- **pays** : Nom du pays (ex: France, Belgique, Suisse)
- **dept** : Code département (ex: 75, 13, BRU, GE)
- **timestamp** : Date du jour au format `YYYY-MM-DD`

**Exemples :**
- `newsletter-France-75-2026-01-29.html`
- `newsletter-Belgique-BRU-2026-01-29.html`
- `newsletter-Suisse-GE-2026-01-29.html`

---

## 🔧 Fonctionnement Technique

### 1. Service de Sauvegarde

**Fichier :** `server/src/services/newsletterFileService.ts`

Le service expose les fonctions suivantes :

```typescript
// Sauvegarde le HTML d'une newsletter envoyée
saveNewsletterHtml(job, htmlContent): Promise<string>

// Récupère le contenu HTML d'une newsletter sauvegardée
getNewsletterHtml(country, departmentCode, date): Promise<string | null>

// Liste toutes les newsletters sauvegardées pour un pays et une date
listSavedNewsletters(country, date?): Promise<Array<{...}>>

// Supprime une newsletter sauvegardée
deleteNewsletterHtml(country, departmentCode, date): Promise<void>
```

### 2. Intégration avec BullMQ

**Fichier :** `server/src/queues/newsletterQueue.ts`

Après l'envoi réussi d'une newsletter, le worker BullMQ :

1. Récupère le job de newsletter depuis la base de données
2. Génère le HTML final de la newsletter
3. Sauvegarde automatiquement le HTML dans la structure de dossiers
4. Log la réussite de l'opération

```typescript
worker.on('completed', async (job) => {
  // Récupération du job
  const newsletterJob = await prisma.newsletterJob.findUnique({...});

  // Génération du HTML
  const htmlContent = await buildNewsletterHtml(jobWithItems);

  // Sauvegarde automatique
  await saveNewsletterHtml(jobWithItems, htmlContent);
});
```

---

## 🌐 API Endpoints

### 1. Lister les newsletters sauvegardées

```http
GET /api/newsletters/saved?country=France&date=2026-01-29
```

**Paramètres :**
- `country` (requis) : Nom du pays
- `date` (optionnel) : Date au format `YYYY-MM-DD`

**Réponse :**
```json
{
  "country": "France",
  "date": "2026-01-29",
  "count": 3,
  "newsletters": [
    {
      "fileName": "newsletter-France-75-2026-01-29.html",
      "filePath": "/Campagnes/France/2026-01-29/newsletter-France-75-2026-01-29.html",
      "department": "75"
    },
    {
      "fileName": "newsletter-France-13-2026-01-29.html",
      "filePath": "/Campagnes/France/2026-01-29/newsletter-France-13-2026-01-29.html",
      "department": "13"
    }
  ]
}
```

### 2. Télécharger une newsletter sauvegardée

```http
GET /api/newsletters/saved/download?country=France&department=75&date=2026-01-29
```

**Paramètres :**
- `country` (requis) : Nom du pays
- `department` (optionnel) : Code département
- `date` (requis) : Date au format `YYYY-MM-DD`

**Réponse :**
- Content-Type: `text/html; charset=utf-8`
- Content-Disposition: `attachment; filename="newsletter-France-75-2026-01-29.html"`
- Body: Contenu HTML du fichier

---

## 📝 Cas d'Utilisation

### 1. Sauvegarde automatique après envoi

Lorsqu'une newsletter est envoyée avec succès :

```typescript
// Dans le worker BullMQ
const job = await sendNewsletterToSubscribers(newsletterJob);

// Après succès, sauvegarde automatique
await saveNewsletterHtml(job, htmlContent);
```

### 2. Téléchargement depuis l'admin

Depuis le panneau d'administration, un admin peut :

1. Lister toutes les newsletters pour un pays et une date
2. Télécharger le fichier HTML d'une newsletter spécifique
3. Consulter l'historique des newsletters envoyées

### 3. Archivage et backup

Les fichiers HTML sont automatiquement :

- Organisés par pays et par date
- Sauvegardés dans le dossier `/Campagnes/`
- Disponibles pour téléchargement
- Faciles à archiver ou backup

---

## 🔐 Sécurité

- **Authentication requise** : Tous les endpoints nécessitent une authentification
- **Admin uniquement** : Les endpoints sont protégés par `requireAdmin`
- **Validation des paramètres** : Tous les paramètres sont validés
- **Safe path traversal** : Les chemins de fichiers sont construits de manière sécurisée

---

## 🚀 Utilisation depuis le Frontend

### Exemple avec React

```tsx
import { apiService } from '../services/apiService';

// Lister les newsletters sauvegardées
const listNewsletters = async (country: string, date?: string) => {
  const params = new URLSearchParams({ country });
  if (date) params.set('date', date);

  const response = await fetch(`/api/newsletters/saved?${params}`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
  });

  return response.json();
};

// Télécharger une newsletter
const downloadNewsletter = async (country: string, department: string, date: string) => {
  const params = new URLSearchParams({
    country,
    department,
    date,
  });

  const response = await fetch(`/api/newsletters/saved/download?${params}`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
  });

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `newsletter-${country}-${department}-${date}.html`;
  a.click();
};
```

---

## 📊 Statistiques et Monitoring

### Logs

Le système génère les logs suivants :

```bash
# Sauvegarde réussie
[INFO] Newsletter HTML saved successfully
  - jobId: xxx
  - country: France
  - department: 75
  - filePath: /Campagnes/France/2026-01-29/newsletter-France-75-2026-01-29.html

# Erreur de sauvegarde
[ERROR] Failed to save newsletter HTML
  - error: ...
  - jobId: xxx
  - country: France
```

---

## 🔄 Évolutions Futures

### Améliorations possibles

1. **Export PDF**
   - Générer automatiquement un PDF du HTML
   - Permettre le téléchargement en PDF

2. **Export CSV**
   - Exporter les statistiques de la newsletter en CSV
   - Inclure les données d'ouverture et de clic

3. **Compression**
   - Compresser les anciens newsletters en ZIP
   - Archive automatique après X jours

4. **Interface UI**
   - Ajouter une interface de navigation dans les dossiers
   - Prévisualisation des newsletters avant téléchargement

5. **Search**
   - Rechercher des newsletters par date, pays, département
   - Filtres avancés et tri

---

## 🛠️ Maintenance

### Nettoyage des anciens fichiers

```bash
# Supprimer les newsletters de plus de 90 jours
find /Campagnes/ -name "*.html" -mtime +90 -delete

# Archiver les newsletters de 2025
tar -czf newsletters-2025.tar.gz /Campagnes/*/2025-*/
```

### Backup

```bash
# Sauvegarder tout le dossier Campagnes
rsync -av /Campagnes/ /backup/campagnes/
```

---

*Document généré automatiquement - 2026-01-29*
