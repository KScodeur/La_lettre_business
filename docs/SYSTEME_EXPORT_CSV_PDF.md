# 📊 Système d'Export CSV et PDF

**Date d'implémentation :** 2026-01-29
**Statut :** ✅ **FONCTIONNEL**

---

## 📋 Vue d'ensemble

Le système d'export permet aux utilisateurs de télécharger leurs statistiques et données en **format CSV** (pour analyse dans Excel/Google Sheets) ou en **format PDF** (pour des rapports clients professionnels).

---

## 🎯 Fonctionnalités implémentées

### 1. Export CSV (Comma-Separated Values)

**Fichiers impliqués :**
- `server/src/services/exportCsvService.ts` - Service de génération CSV
- `server/src/routes/analytics.ts` - Endpoints API
- `pages/Dashboard.tsx` - Boutons d'export globaux
- `pages/AdDetail.tsx` - Boutons d'export par annonce

**Endpoints disponibles :**

| Endpoint | Description | Auth |
|----------|-------------|------|
| `GET /api/analytics/export/overview` | Stats globales utilisateur | ✅ Utilisateur |
| `GET /api/analytics/export/ads` | Liste de toutes les annonces | ✅ Utilisateur |
| `GET /api/analytics/export/ad/:id` | Stats détaillées d'une annonce | ✅ Utilisateur |
| `GET /api/analytics/export/newsletter/:jobId` | Stats d'une newsletter | ✅ Admin |

**Fonctionnalités CSV :**
- ✅ Encodage UTF-8 avec BOM pour compatibilité Excel
- ✅ Échappement automatique des virgules, guillemets et sauts de ligne
- ✅ Formatage des nombres au standard français (virgule comme séparateur décimal)
- ✅ Formatage des dates au format français (JJ/MM/AAAA HH:MM)
- ✅ Organisation en sections (Infos générales, Historique, etc.)

**Exemple de contenu CSV :**

```csv
=== INFORMATIONS GÉNÉRALES ===

Métrique,Valeur
Total des annonces,15
Annonces publiées,12
Annonces en attente,3
Total des clics,1245
CTR moyen,"3,45%"

=== HISTORIQUE DES NEWSLETTERS ===

ID Newsletter,Date d'envoi,Département,Pays,Statut,Ouvertures,Clics,Nb. articles
job_123,29/01/2026 09:00,75,France,SENT,245,89,5
job_124,29/01/2026 09:00,13,France,SENT,189,67,4
```

---

### 2. Export PDF (Portable Document Format)

**Fichiers implémentés :**
- `server/src/services/exportPdfService.ts` - Service de génération PDF
- `server/src/routes/analytics.ts` - Endpoints API
- `pages/Dashboard.tsx` - Boutons d'export globaux
- `pages/AdDetail.tsx` - Boutons d'export par annonce

**Dépendance :**
- `pdfkit@^0.15.0` - Librairie de génération PDF pour Node.js

**Endpoints disponibles :**

| Endpoint | Description | Auth |
|----------|-------------|------|
| `GET /api/analytics/export/overview/pdf` | Rapport PDF des stats globales | ✅ Utilisateur |
| `GET /api/analytics/export/ad/:id/pdf` | Rapport PDF d'une annonce | ✅ Utilisateur |
| `GET /api/analytics/export/newsletter/:jobId/pdf` | Rapport PDF d'une newsletter | ✅ Admin |

**Fonctionnalités PDF :**
- ✅ Format A4 standard
- ✅ En-tête professionnel avec titre et date de génération
- ✅ Informations organisées en sections claires
- ✅ Tableaux pour les données de newsletter
- ✅ Gestion automatique des sauts de page
- ✅ Formatage cohérent (Helvetica, Helvetica-Bold)

**Structure d'un PDF d'annonce :**

```
╔══════════════════════════════════════════════════════════╗
║           RAPPORT D'ANNONCE                              ║
║     Généré le 29/01/2026 à 14:30                         ║
╠══════════════════════════════════════════════════════════╣
║                                                           ║
║  Informations de l'annonce                               ║
║  ─────────────────────────────────                       ║
║  Titre: Offre d'emploi - Développeur React              ║
║  Description: Nous recherchons un développeur...         ║
║  Département: 75                                         ║
║  Secteur: Informatique                                   ║
║  Statut: PUBLISHED                                       ║
║  Clics totaux: 234                                       ║
║  CTR: 4,52%                                              ║
║  ...                                                     ║
║                                                           ║
║  Historique des Newsletters (tableau)                    ║
║  ─────────────────────────────────                       ║
║  │ Date     │ Dépt │ Pays   │ Statut │ Opens │ Clics │ │
║  │ 29/01/26 │ 75   │ France│ SENT   │ 245   │ 89    │ │
║  │ 28/01/26 │ 75   │ France│ SENT   │ 198   │ 72    │ │
║  ...                                                     ║
╚══════════════════════════════════════════════════════════╝
```

---

## 🚀 Utilisation

### Depuis le Dashboard (Statistiques globales)

1. Naviguez vers le Dashboard
2. En haut de la section "Statistiques globales", vous trouverez 3 boutons d'export :
   - **Stats CSV** : Exporte les statistiques globales en CSV
   - **Stats PDF** : Génère un rapport PDF des statistiques globales
   - **Annonces CSV** : Exporte la liste complète de vos annonces en CSV

### Depuis la page de détail d'une annonce

1. Naviguez vers la page "Mes Annonces"
2. Cliquez sur "Voir les métriques" pour une annonce
3. Dans la page de détail, en haut à droite, cliquez sur :
   - **CSV** : Exporte les stats détaillées de l'annonce en CSV
   - **PDF** : Génère un rapport PDF complet de l'annonce

---

## 📦 Données exportées

### Export Stats Globales (CSV/PDF)

- Total des annonces
- Annonces publiées
- Annonces en attente
- Total des clics
- CTR moyen

### Export Liste des Annonces (CSV)

- ID de l'annonce
- Titre
- Département
- Secteur
- Statut
- Nombre de clics
- CTR (%)
- Premium (Oui/Non)
- Pays
- Date de création
- Date de mise à jour

### Export Détail Annonce (CSV/PDF)

**Informations générales :**
- ID, Titre, Description
- Département, Secteur, Statut
- Clics totaux, CTR
- Pays, Premium
- URL cible
- Dates de création et mise à jour

**Historique des newsletters :**
- ID Newsletter
- Date d'envoi
- Département
- Pays
- Statut
- Nombre d'ouvertures
- Nombre de clics
- Nombre d'articles

---

## 🔧 Architecture technique

### Backend

```typescript
// Service CSV
server/src/services/exportCsvService.ts
├── arrayToCsv()          // Convertit un tableau en CSV
├── formatDate()          // Formate les dates en français
├── formatNumber()        // Formate les nombres en français
├── exportOverviewCsv()   // Export stats globales
├── exportAdCsv()         // Export annonce détaillée
├── exportNewsletterCsv() // Export newsletter (admin)
└── exportAdsListCsv()    // Export liste annonces

// Service PDF
server/src/services/exportPdfService.ts
├── formatDate()          // Formate les dates
├── formatNumber()        // Formate les nombres
├── generateOverviewPdf() // Génère PDF stats globales
├── generateAdPdf()       // Génère PDF annonce
└── generateNewsletterPdf() // Génère PDF newsletter
```

### Frontend

```typescript
// Dashboard
pages/Dashboard.tsx
├── handleExportOverviewCsv()   // Télécharge CSV stats globales
├── handleExportOverviewPdf()   // Télécharge PDF stats globales
└── handleExportAdsListCsv()    // Télécharge CSV annonces

// AdDetail
pages/AdDetail.tsx
├── handleExportCsv()  // Télécharge CSV annonce
└── handleExportPdf()  // Télécharge PDF annonce
```

---

## 🎨 UI/UX

### Boutons d'export

**Design :**
- Icônes lucide-react (FileSpreadsheet, FileText)
- Style cohérent avec le reste de l'application
- Bordures, hover effects
- Titres explicites (tooltips)

**Placement :**
- Dashboard : En haut de la section KPI, à droite du titre
- AdDetail : En haut de la page, à côté du bouton "Retour"

**Feedback :**
- Téléchargement automatique du fichier
- Nom de fichier avec date : `stats-overview-2026-01-29.csv`
- Alertes en cas d'erreur

---

## 📊 Cas d'usage

### Pour les annonceurs

1. **Analyse externe** : Exporter les données en CSV pour les analyser dans Excel ou Google Sheets
2. **Rapports clients** : Générer des PDF professionnels pour partager avec les équipes ou clients
3. **Archivage** : Garder une trace des statistiques à un instant T
4. **Comparaison** : Comparer les performances dans le temps en exportant régulièrement

### Pour les administrateurs

1. **Audit** : Vérifier les performances des newsletters envoyées
2. **Reporting** : Générer des rapports détaillés sur les campagnes
3. **Support** : Fournir des preuves de performance aux annonceurs

---

## 🔐 Sécurité

- ✅ Tous les endpoints sont protégés par `requireAuth`
- ✅ Les exports de newsletters nécessitent `requireAdmin`
- ✅ Vérification que l'utilisateur a bien le droit d'exporter les données (userId check)
- ✅ Pas de données sensibles exposées (mots de passe, tokens, etc.)

---

## 🚀 Améliorations futures (Optionnelles)

1. **Export par période** : Permettre de sélectionner une date de début/fin
2. **Export multi-format** : Proposer d'autres formats (Excel XLSX, JSON)
3. **Graphiques dans les PDF** : Inclure des visualisations dans les rapports PDF
4. **Personnalisation** : Permettre de choisir quelles données inclure
5. **Email automatique** : Envoyer les exports par email automatiquement

---

## 📝 Notes d'implémentation

### CSV
- Utilisation de l'encodage UTF-8 avec BOM (`\uFEFF`) pour la compatibilité Excel
- Échappement conforme aux RFC 4180 (standard CSV)
- Formatage français pour les nombres et dates

### PDF
- Utilisation de `pdfkit` pour la génération côté serveur
- Gestion automatique des sauts de page
- Format A4 avec marges standards (50px)
- Police Helvetica pour une compatibilité maximale

---

## ✅ Checklist de déploiement

- [x] Service d'export CSV créé
- [x] Service d'export PDF créé
- [x] Endpoints API implémentés
- [x] Interface Dashboard mise à jour
- [x] Interface AdDetail mise à jour
- [x] Tests manuels réalisés
- [x] Documentation créée

---

**Document mis à jour le 2026-01-29**
**Implémentation complète et fonctionnelle ✅**
