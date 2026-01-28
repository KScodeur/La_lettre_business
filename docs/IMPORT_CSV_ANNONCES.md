# Import CSV pour Annonces d'Affiliation

**Date** : 27 Janvier 2026
**Version** : 1.0
**Statut** : ✅ Implémenté

---

## Table des Matières

1. [Vue d'ensemble](#vue-densemble)
2. [Fichiers modifiés/créés](#fichiers-modifiéscréés)
3. [Format CSV attendu](#format-csv-attendu)
4. [Utilisation](#utilisation)
5. [API Backend](#api-backend)
6. [Composant Frontend](#composant-frontend)
7. [Exemples](#exemples)

---

## Vue d'ensemble

Cette fonctionnalité permet aux administrateurs d'importer en masse des offres d'affiliation via un fichier CSV. Elle est accessible depuis le tableau d'administration dans l'onglet "Newsletters".

### Points clés

- ✅ Upload via drag-and-drop ou sélection de fichier
- ✅ Validation des données ligne par ligne
- ✅ Gestion des erreurs détaillée
- ✅ Template CSV téléchargeable
- ✅ Maximum 5MB par fichier
- ✅ Support de toutes les colonnes du modèle AffiliateOffer

---

## Fichiers modifiés/créés

### Backend

**`server/src/routes/affiliates.ts`**
- Ajout de la route `POST /affiliates/import/csv`
- Configuration multer pour l'upload
- Parser CSV avec validation Zod
- Gestion des erreurs avec rapports détaillés

**Dépendances installées :**
```bash
npm install multer csv-parser @types/multer
```

### Frontend

**`components/CsvImportModal.tsx`** (Nouveau)
- Modal d'import CSV complet
- Interface drag-and-drop
- Affichage des résultats d'import
- Téléchargement de template

**`pages/Admin.tsx`**
- Ajout du bouton d'import dans l'onglet Newsletters
- Handlers pour l'import et le template
- État pour gérer le modal et les résultats

### Documentation

**`affiliations_template.csv`** (Nouveau)
- Template CSV avec exemples
- 4 lignes d'exemple variées

---

## Format CSV attendu

### Colonnes

| Colonne | Requis | Type | Description | Valeur par défaut |
|---------|:------:|------|-------------|-------------------:|
| `title` | ✅ | string | Titre de l'offre (3-200 caractères) | - |
| `body` | ✅ | string | Description (10-2000 caractères) | - |
| `url` | ✅ | string | URL de destination (URL valide) | - |
| `cta` | ❌ | string | Texte du bouton CTA (2-50 caractères) | "En savoir plus" |
| `image` | ❌ | string | URL de l'image (URL valide) | null |
| `countries` | ❌ | string | Pays séparés par virgule | "All" |
| `departments` | ❌ | string | Départements séparés par virgule | "All" |
| `priority` | ❌ | string | Priorité de 1 à 10 | "5" |
| `active` | ❌ | string | Activation ("true" ou "false") | "true" |
| `rotation` | ❌ | string | Rotation activée ("true" ou "false") | "true" |

### Notes importantes

- Les colonnes `countries` et `departments` acceptent des valeurs séparées par virgule
- Utilisez `"All"` pour tous les pays/départements
- Les URLs doivent être complètes avec `https://` ou `http://`
- Les booléens doivent être en minuscules : `true` ou `false`
- L'encodage du fichier doit être UTF-8

---

## Utilisation

### Depuis l'interface Admin

1. **Accéder au panneau Admin**
   ```
   Admin → Onglet "Newsletters"
   ```

2. **Ouvrir le modal d'import**
   - Cliquez sur le bouton vert avec l'icône ⬆️ (Upload)
   - Le bouton se trouve à côté du bouton ➈ (Ajouter)

3. **Télécharger le template (optionnel)**
   - Cliquez sur "Télécharger le template"
   - Ouvrez le fichier pour voir le format attendu

4. **Importer un fichier CSV**
   - Glissez-déposez un fichier CSV dans la zone désignée
   - OU cliquez pour sélectionner un fichier
   - Cliquez sur "Importer"

5. **Vérifier les résultats**
   - Les annonces créées avec succès sont affichées
   - Les erreurs éventuelles sont détaillées ligne par ligne
   - La liste des affiliations est rafraîchie automatiquement

---

## API Backend

### Endpoint

```
POST /api/affiliates/import/csv
```

### Headers

```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

### Body

```
file: <fichier CSV>
```

### Réponse en cas de succès

```json
{
  "success": true,
  "total": 10,
  "created": 8,
  "skipped": 2,
  "offers": [
    {
      "id": "uuid",
      "title": "Offre Spéciale -50%",
      "body": "Découvrez notre offre exceptionnelle...",
      "ctaText": "En savoir plus",
      "targetUrl": "https://example.com/offer1",
      "imageUrl": "https://example.com/img1.jpg",
      "countries": ["France"],
      "departments": ["All"],
      "priority": 1,
      "active": true,
      "rotationEnabled": true,
      "createdAt": "2026-01-27T10:00:00.000Z"
    }
  ],
  "errors": [
    {
      "row": 3,
      "error": "url: Invalid url",
      "data": {
        "title": "Offre invalide",
        "url": "not-a-url"
      }
    }
  ]
}
```

### Réponse en cas d'erreur

```json
{
  "error": "Aucun fichier fourni"
}
```

---

## Composant Frontend

### CsvImportModal

#### Props

```typescript
interface CsvImportModalProps {
  isOpen: boolean;           // État d'ouverture du modal
  onClose: () => void;       // Callback de fermeture
  onImport: (file: File) => Promise<void>;  // Callback d'import
  onDownloadTemplate: () => void;  // Callback de téléchargement
  importing?: boolean;       // État d'import en cours
  importResult?: {           // Résultat de l'import
    total: number;
    created: number;
    skipped: number;
    errors?: any[];
  } | null;
}
```

#### Utilisation

```tsx
import CsvImportModal from '../components/CsvImportModal';

function Admin() {
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvImportResult, setCsvImportResult] = useState(null);

  const handleCsvImport = async (file: File) => {
    setCsvImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/affiliates/import/csv', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();
      setCsvImportResult(result);
    } finally {
      setCsvImporting(false);
    }
  };

  return (
    <>
      <button onClick={() => setCsvModalOpen(true)}>
        Importer CSV
      </button>

      <CsvImportModal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onImport={handleCsvImport}
        onDownloadTemplate={downloadTemplate}
        importing={csvImporting}
        importResult={csvImportResult}
      />
    </>
  );
}
```

---

## Exemples

### Exemple de fichier CSV valide

```csv
title,body,cta,url,image,countries,departments,priority,active,rotation
Offre Spéciale -50%,Découvrez notre offre exceptionnelle sur tous nos produits. Profitez de réductions exclusives.,En savoir plus,https://example.com/offer1,https://example.com/img1.jpg,France,All,1,true,true
Vente Privée,L'accès VIP à nos ventes privées jusqu'à dimanche minuit. Ne manquez pas cette opportunité unique.,Voir l'offre,https://example.com/sale,https://example.com/img2.jpg,All,33,75,69,3,true,true
Formation Pro -40%,Boostez votre carrière avec nos formations professionnelles certifiantes. Financement disponible.,Découvrir,https://example.com/training,https://example.com/img3.jpg,France,All,5,true,false
Smartphone Promo,Promo exclusive sur les derniers smartphones. Garantie 2 ans incluse.,Commander,https://example.com/phones,https://example.com/img4.jpg,France,75,92,93,94,2,true,true
```

### Exemples de valeurs

#### Pays et départements multiples

```csv
title,body,url,countries,departments
Offre nationale,Offre pour toute la France,https://example.com,France,All
Offre régionale,Offre pour l'Île-de-France,https://example.com,France,75,92,93,94
Offre multi-départements,Offre pour plusieurs départements,https://example.com,France,33,69,75
Offre internationale,Offre pour plusieurs pays,https://example.com,France,Belgique,Suisse,All
```

#### Priorités et rotation

```csv
title,body,url,priority,rotation
Offre prioritaire,Offre haute priorité avec rotation,https://example.com,1,true
Offre fixe,Offre moyenne priorité sans rotation,https://example.com,5,false
Offre par défaut,Offre avec valeurs par défaut,https://example.com,,,,
```

### Erreurs courantes

#### URL invalide

```csv
title,body,url
Offre erreur,Cette URL est invalide,not-a-url
```

**Erreur :** `url: Invalid url`

#### Titre trop court

```csv
title,body,url
AB,Titre trop court,https://example.com
```

**Erreur :** `title: String must contain at least 3 character(s)`

#### Description trop courte

```csv
title,body,url
Offre,Court,https://example.com
```

**Erreur :** `body: String must contain at least 10 character(s)`

---

## Tests

### Tester l'import

1. **Télécharger le template**
   - Utilisez le bouton dans le modal
   - OU ouvrez `affiliations_template.csv`

2. **Modifier le fichier**
   - Ajoutez vos propres offres
   - Respectez le format des colonnes

3. **Importer le fichier**
   - Ouvrez le modal d'import
   - Sélectionnez votre fichier
   - Vérifiez les résultats

### Fichier de test

```csv
title,body,cta,url,image,countries,departments,priority,active,rotation
Test Offre 1,Ceci est une offre de test pour vérifier l'import,Voir,https://example.com/test1,https://example.com/img.jpg,France,33,5,true,true
Test Offre 2,Deuxième offre de test avec tous les départements,Acheter,https://example.com/test2,,All,All,3,true,false
```

---

## Dépannage

### Le fichier n'est pas accepté

- **Vérifiez l'extension** : Le fichier doit être en `.csv`
- **Vérifiez la taille** : Maximum 5MB
- **Vérifiez l'encodage** : UTF-8 recommandé

### Certaines lignes sont ignorées

- **Consultez les erreurs** : Le modal affiche les erreurs ligne par ligne
- **Vérifiez les formats** : URLs valides, longueurs minimales respectées
- **Vérifiez les séparateurs** : Utilisez des virgules (`,`)

### L'import est lent

- **Taille du fichier** : Plus le fichier est gros, plus l'import est long
- **Validation** : Chaque ligne est validée individuellement
- **Base de données** : La création des enregistrements prend du temps

---

## Sécurité

- ✅ Authentification requise (token JWT)
- ✅ Rôle admin requis
- ✅ Validation des données avec Zod
- ✅ Limite de taille de fichier (5MB)
- ✅ Type de fichier vérifié (.csv uniquement)
- ✅ Sanitisation des entrées

---

## Améliorations futures

### Phase 2 (Optionnel)

- [ ] Support de l'import depuis une URL
- [ ] Export des affiliations existantes en CSV
- [ ] Prévisualisation avant import
- [ ] Mode "mise à jour" pour modifier des offres existantes
- [ ] Import Excel (xlsx)
- [ ] Validation asynchrone pour gros fichiers

---

## Support

Pour toute question ou problème :

1. Consultez ce document
2. Vérifiez les exemples fournis
3. Contactez l'équipe technique

---

*Document mis à jour le 27 Janvier 2026*
*Projet LLB-v2 - Import CSV d'Annonces*
