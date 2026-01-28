# Guide d'utilisation des Dialogues de Confirmation

Ce projet utilise un système de **dialogues de confirmation personnalisés** pour remplacer les `confirm()` et `window.confirm()` natives.

## Installation

Le système est déjà configuré dans le projet via :
1. **Composant** : `components/ConfirmDialog.tsx`
2. **Provider** : Ajouté dans `App.tsx`
3. **Hook** : `useConfirm()` pour une utilisation facile

## Utilisation de base

### Importer le hook

```tsx
import { useConfirm } from '../components/ConfirmDialog';
```

### Utiliser dans un composant fonctionnel

```tsx
function MyComponent() {
  const confirm = useConfirm();

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: 'Supprimer l\'élément',
      message: 'Êtes-vous sûr de vouloir supprimer cet élément ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });

    if (confirmed) {
      // Effectuer l'action
    }
  };

  return <button onClick={handleDelete}>Supprimer</button>;
}
```

## Options disponibles

### Interface ConfirmDialogOptions

```tsx
interface ConfirmDialogOptions {
  title: string;              // Titre de la boîte de dialogue
  message?: string;           // Message d'explication (optionnel)
  confirmText?: string;       // Texte du bouton de confirmation (défaut: 'Confirmer')
  cancelText?: string;        // Texte du bouton d'annulation (défaut: 'Annuler')
  type?: 'danger' | 'warning' | 'info';  // Type de dialogue (défaut: 'info')
}
```

### Types de dialogues

#### 1. **danger** - Pour les actions destructrices
- Icône : ❌ rouge (XCircle)
- Bouton de confirmation : Rouge
- Utilisation : Suppression, bannissement, etc.

```tsx
await confirm({
  title: 'Supprimer le pack',
  message: 'Êtes-vous sûr de vouloir supprimer ce pack ?',
  confirmText: 'Supprimer',
  type: 'danger',
});
```

#### 2. **warning** - Pour les actions modérément risquées
- Icône : ⚠️ jaune (AlertTriangle)
- Bouton de confirmation : Jaune
- Utilisation : Désactivation, changement de statut, etc.

```tsx
await confirm({
  title: 'Désactiver l\'offre',
  message: 'Voulez-vous vraiment désactiver cette offre ?',
  confirmText: 'Désactiver',
  type: 'warning',
});
```

#### 3. **info** - Pour les actions neutres
- Icône : ✅ bleu (Check)
- Bouton de confirmation : Bleu
- Utilisation : Validation, confirmation simple, etc.

```tsx
await confirm({
  title: 'Valider les modifications',
  message: 'Confirmer les changements ?',
  type: 'info',
});
```

## Exemples d'utilisation dans le projet

### 1. Suppression avec confirmation (Admin.tsx)

```tsx
import { useConfirm } from '../components/ConfirmDialog';
import { toastSuccess } from '../utils/toast';

const Admin = () => {
  const confirm = useConfirm();

  const handleDeletePack = async (id: string) => {
    const confirmed = await confirm({
      title: 'Supprimer le pack',
      message: 'Êtes-vous sûr de vouloir supprimer ce pack ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });

    if (!confirmed) return;

    // Effectuer la suppression
    await apiService.packs.remove(id);
    setPacks(prev => prev.filter(p => p.id !== id));
    toastSuccess('Pack supprimé avec succès');
  };
};
```

### 2. Confirmation avec texte dynamique

```tsx
const handleBanUser = async (user: User) => {
  const status = user.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE';

  const confirmed = await confirm({
    title: status === 'BANNED' ? 'Bannir l\'utilisateur' : 'Débannir l\'utilisateur',
    message: `Voulez-vous vraiment ${status === 'BANNED' ? 'bannir' : 'débanir'} ${user.name} ?`,
    confirmText: status === 'BANNED' ? 'Bannir' : 'Débanir',
    type: 'danger',
  });

  if (!confirmed) return;

  // Effectuer l'action...
  toastSuccess(`Utilisateur ${status === 'BANNED' ? 'banni' : 'débanni'} avec succès`);
};
```

### 3. Utilisation courte (juste le message)

```tsx
// Version courte avec juste un message
const confirmed = await confirm('Êtes-vous sûr ?');
if (confirmed) {
  // ...
}
```

## Fonctionnalités

### ✅ Avantages

1. **Non-bloquant** : Ne freeze pas l'interface comme `window.confirm()`
2. **Design moderne** : Animation fluide et style personnalisé
3. **Responsive** : S'adapte à tous les écrans
4. **Accessible** : Support du clavier et ARIA labels
5. **Dark mode** : S'adapte automatiquement au thème
6. **Personnalisable** : Facile à modifier avec Tailwind CSS

### 🎨 Design

- **Backdrop** : Fond sombre avec effet de flou
- **Animation** : Zoom in + fade in
- **Position** : Centré avec max-width de 512px
- **Couleurs** : Adaptées selon le type (danger/warning/info)
- **Fermeture** :
  - Bouton X en haut à droite
  - Bouton Annuler
  - Clic sur le backdrop
  - Touche Escape

### 🔧 Personnalisation

Pour personnaliser le style, modifiez `components/ConfirmDialog.tsx` :

```tsx
// Couleurs des boutons
const getConfirmButtonClass = () => {
  switch (dialog?.options.type) {
    case 'danger':
      return 'bg-red-500 hover:bg-red-600 focus:ring-red-500';
    case 'warning':
      return 'bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-500';
    default:
      return 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-500';
  }
};
```

## Migration depuis `confirm()` natif

### Avant (natif)
```tsx
if (!confirm("Supprimer cet élément ?")) {
  return;
}
// Effectuer l'action
```

### Après (personnalisé)
```tsx
const confirmed = await confirm({
  title: 'Supprimer l\'élément',
  message: 'Êtes-vous sûr de vouloir supprimer cet élément ?',
  confirmText: 'Supprimer',
  type: 'danger',
});

if (!confirmed) return;

// Effectuer l'action
toastSuccess('Élément supprimé avec succès');
```

## Remplacement effectué dans le projet

Toutes les `confirm()` et `window.confirm()` ont été remplacées dans :
- ✅ `Admin.tsx` - 6 remplacements
  - `handleBanUser` : Bannissement/débannissement utilisateur
  - `handleDeletePack` : Suppression de pack
  - `handleDeletePromo` : Suppression de code promo
  - `handleDeleteAffiliate` : Suppression d'offre partenaire
  - `handleToggleAffiliateStatus` : Activation/désactivation d'offre
  - `handleRefundTransaction` : Remboursement de transaction

## Bonnes pratiques

1. **Toujours utiliser await** : La fonction retourne une Promise
2. **Vérifier la réponse** : Toujours vérifier `if (!confirmed) return;`
3. **Choisir le bon type** : `danger` pour suppression, `warning` pour modifications
4. **Messages clairs** : Expliquez clairement ce qui va se passer
5. **Feedback utilisateur** : Ajoutez un toast de succès après l'action
6. **Gestion des erreurs** : Essayez/catchez les appels API

## Compatibilité

- ✅ Compatible avec tous les navigateurs modernes
- ✅ Mobile-friendly
- ✅ Touch-friendly
- ✅ Clavier (Escape pour fermer)
- ✅ Accessibilité (ARIA)
- ✅ Dark mode

## Fichiers du système

1. **`components/ConfirmDialog.tsx`** - Composant et Provider
2. **`App.tsx`** - Configuration du Provider
3. **`pages/Admin.tsx`** - Exemples d'utilisation

## Ressources

- [React Context API](https://react.dev/reference/react/useContext)
- [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/)
