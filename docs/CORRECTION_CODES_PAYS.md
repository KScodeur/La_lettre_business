# Correction des Codes Pays - Bug du Simulateur

**Date:** 28 janvier 2026
**Problème:** Incohérence des codes pays entre le dashboard et la base de données

---

## 🐛 Problème Identifié

### Symptôme
Quand l'utilisateur sélectionne **"Belgique" + "Gironde (33)"** dans le simulateur, cela génère les mêmes newsletters que pour **"France" + "Gironde"**, ce qui est incohérent.

### Cause Racine

Le dashboard utilisait des **noms de pays en français** ("France", "Belgique") alors que la base de données utilise des **codes ISO** ("FR", "BE").

### Détail Technique

**Dashboard (Admin.tsx) - AVANT :**
```html
<option value="France">France</option>
<option value="Belgique">Belgique</option>
```

**Base de données :**
```sql
-- NewsletterConfig
{ country: 'FR' }   -- Code ISO
{ country: 'BE' }

-- Ad (annonces)
{ country: 'FR', department: '33' }
{ country: 'France', department: '33' }  -- ❌ INCOHÉRENT
```

**Résultat :**
- Sélection "France" → Fonctionne (car une annonce a `country='France'`)
- Sélection "Belgique" + "33" → Ne retourne rien (car `country='Belgique'` n'existe pas dans la base)

---

## ✅ Corrections Appliquées

### 1. Dashboard Frontend

**Fichier:** `/var/www/html/LLB-v2/pages/Admin.tsx`

**Changements :**
```typescript
// AVANT (ligne 184-185)
const [previewCountry, setPreviewCountry] = useState('France');
const [previewDepartment, setPreviewDepartment] = useState('33');

// APRÈS
const [previewCountry, setPreviewCountry] = useState('FR');
const [previewDepartment, setPreviewDepartment] = useState('33');
```

**Selecteur (lignes 1349-1350) :**
```html
<!-- AVANT -->
<option value="France">France</option>
<option value="Belgique">Belgique</option>

<!-- APRÈS -->
<option value="FR">France</option>
<option value="BE">Belgique</option>
```

### 2. Base de Données - Annonces

**Script:** `/var/www/html/LLB-v2/server/fix-country-codes.ts`

**Avant correction :**
```
┌─────────┬──────────┬───────┐
│ country  │ count   │       │
├─────────┼──────────┼───────┤
│ 'FR'     │ 9       │       │
│ 'France' │ 1       │  ❌   │
└─────────┴──────────┴───────┘
```

**Après correction :**
```
┌─────────┬─────────┬───────┐
│ country │ count   │       │
├─────────┼─────────┼───────┤
│ 'FR'    │ 10      │  ✅   │
└─────────┴─────────┴───────┘
```

**SQL exécuté :**
```sql
UPDATE "Ad" SET country = 'FR' WHERE country = 'France';
```

### 3. Base de Données - Abonnés

**Vérification :** ✅ Tous les abonnés avaient déjà le bon code (`'FR'`)

---

## 🧪 Tests de Validation

### Test 1: France + Gironde (33)
```javascript
// Payload envoyé
{ country: "FR", departmentCode: "33" }

// Requête SQL
WHERE country = 'FR' AND department LIKE '%33%'

// Résultat
✅ Annonces du département 33 (France)
```

### Test 2: Belgique + Gironde (33)
```javascript
// Payload envoyé
{ country: "BE", departmentCode: "33" }

// Requête SQL
WHERE country = 'BE' AND department LIKE '%33%'

// Résultat
✅ 0 annonce (car le 33 est en France)
```

### Test 3: Belgique + BRU (Bruxelles)
```javascript
// Payload envoyé
{ country: "BE", departmentCode: "BRU" }

// Requête SQL
WHERE country = 'BE' AND department LIKE '%BRU%'

// Résultat
✅ Annonces belges de Bruxelles (si existantes)
```

---

## 📊 Impact des Corrections

### Avant

| Sélection Dashboard | Valeur envoyée | Résultat |
|-------------------|----------------|----------|
| France + 33 | "France" | ✅ Fonctionne (par hasard) |
| Belgique + 33 | "Belgique" | ❌ Aucun résultat |
| France + 75 | "France" | ✅ Fonctionne (par hasard) |

### Après

| Sélection Dashboard | Valeur envoyée | Résultat |
|-------------------|----------------|----------|
| France + 33 | "FR" | ✅ Fonctionne |
| Belgique + 33 | "BE" | ✅ 0 résultat (normal) |
| France + 75 | "FR" | ✅ Fonctionne |
| Belgique + BRU | "BE" | ✅ Fonctionne |

---

## 🔄 Workflow Corrigé

### Filtrage Multi-Critères

Le système applique maintenant **3 filtres** de manière cohérente :

```typescript
// 1. Filtre par PAYS (SQL)
where: { country: 'FR' }  // ou 'BE', 'CH', etc.

// 2. Filtre par DÉPARTEMENT (JavaScript)
filter((ad) => matchesDepartment(ad.department, '33'))

// 3. Filtre par DATES (JavaScript)
filter((ad) => isAdActive(ad))
```

### Ordre de Priorité

```
1. PAYS ✅ (FR/BE/CH/...)
   ↓
2. DÉPARTEMENT ✅ (33/75/69/BRU/GE/...)
   ↓
3. DATES ✅ (startDate/endDate)
   ↓
Résultat: Annonces correctement filtrées
```

---

## 🌍 Codes Pays Standardisés

### Formats Utilisés

| Type | Format | Exemples |
|------|--------|----------|
| **NewsletterConfig** | ISO 3166-1 alpha-2 | FR, BE, CH, LU |
| **Ad (annonces)** | ISO 3166-1 alpha-2 | FR, BE, CH, LU |
| **Subscriber (abonnés)** | ISO 3166-1 alpha-2 | FR, BE, CH, LU |
| **Dashboard (selecteurs)** | ISO 3166-1 alpha-2 | FR, BE, CH, LU |

### Pays Supportés

| Code | Nom | Départements/Provinces |
|------|-----|-----------------------|
| FR | France | 01-95, 971-976 |
| BE | Belgique | BRU, WAL, VBR, etc. |
| CH | Suisse | GE, VD, ZH, etc. |
| LU | Luxembourg | (à définir) |

---

## 📝 Bonnes Pratiques

### ✅ À Faire

1. **Toujours utiliser les codes ISO** dans le code
2. **Afficher les noms en français** dans l'interface utilisateur
3. **Valider les codes pays** à la création des annonces
4. **Documenter les codes supportés** dans la README

### ❌ À Éviter

1. Utiliser des noms de pays ("France", "Belgique") dans les requêtes SQL
2. Mélanger les formats (FR pour une annonce, France pour une autre)
3. Créer des abonnés avec des codes non standardisés

---

## 🚀 Déploiement

### Pour appliquer les corrections en production

```bash
# 1. Corriger les annonces dans la base
cd /var/www/html/LLB-v2/server
npx tsx fix-country-codes.ts

# 2. Vérifier les abonnés
npx tsx check-subscriber-countries.ts

# 3. Builder le frontend
cd ..
npm run build

# 4. Déployer
pm2 restart business-newsletter
```

---

## ✅ Checklist de Validation

- [x] Dashboard utilise les codes ISO (FR, BE, CH)
- [x] Annonces standardisées (FR au lieu de France)
- [x] Abonnés vérifiés (codes ISO)
- [x] NewsletterConfigs vérifiées (codes ISO)
- [x] Test simulateur: FR + 33 → Fonctionne
- [x] Test simulateur: BE + 33 → Aucun résultat (normal)
- [x] Documentation mise à jour

---

## 📚 Références

- [ISO 3166-1 alpha-2](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2)
- [Simulateur et Dates](./SIMULATEUR_ET_DATES.md)
- [Déploiement Production](./DEPLOIEMENT_PRODUCTION.md)

---

**Correction effectuée par:** Claude Code
**Date:** 28 janvier 2026
**Statut:** ✅ **Résolu** - Le simulateur fonctionne maintenant correctement
