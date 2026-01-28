# Guide d'utilisation des Toast Notifications

Ce projet utilise **react-hot-toast** avec un système de toast personnalisé pour remplacer les `alert()` natives.

## Installation

Le package `react-hot-toast` est déjà installé et configuré dans `App.tsx`.

## Utilisation de base

### Importer les fonctions toast

```tsx
import { toastSuccess, toastError, toastWarning, toastInfo, toastLoading } from '../utils/toast';
```

### Types de Toasts disponibles

#### 1. Toast de Succès (toastSuccess)
```tsx
toastSuccess("Opération réussie !");
```
- ✅ Icône verte
- Bordure verte à gauche
- Durée: 4 secondes

#### 2. Toast d'Erreur (toastError)
```tsx
toastError("Une erreur est survenue");
```
- ❌ Icône rouge
- Bordure rouge à gauche
- Durée: 5 secondes

#### 3. Toast d'Avertissement (toastWarning)
```tsx
toastWarning("Veuillez remplir tous les champs");
```
- ⚠️ Icône jaune
- Bordure jaune à gauche
- Durée: 4 secondes

#### 4. Toast d'Information (toastInfo)
```tsx
toastInfo("Nouveau message reçu");
```
- ℹ️ Icône bleue
- Bordure bleue à gauche
- Durée: 4 secondes

#### 5. Toast de Chargement (toastLoading)
```tsx
const dismiss = toastLoading("Traitement en cours...");
// Plus tard, pour fermer le toast:
dismiss();
// ou
toast.dismiss();
```
- ⏳ Icône grise
- Bordure grise à gauche
- Ne se ferme pas automatiquement

### Toast avec Promesse (toastPromise)

```tsx
import { toastPromise } from '../utils/toast';

const promise = fetchData();

toastPromise(promise, {
  loading: 'Chargement des données...',
  success: 'Données chargées avec succès !',
  error: 'Erreur lors du chargement',
});
```

## Utilisation avec le Hook

```tsx
import { useToast } from '../utils/toast';

function MyComponent() {
  const toast = useToast();

  const handleSubmit = async () => {
    try {
      await submitForm();
      toast.success('Formulaire envoyé !');
    } catch (error) {
      toast.error('Erreur lors de l\'envoi');
    }
  };

  return <button onClick={handleSubmit}>Envoyer</button>;
}
```

## Personnalisation

Les toasts sont personnalisés dans `App.tsx`:

```tsx
<Toaster
  position="top-right"          // Position: top-right, top-left, bottom-right, bottom-left, top-center, bottom-center
  reverseOrder={false}          // Ordre d'affichage
  toastOptions={{
    duration: 4000,             // Durée par défaut (ms)
    style: {
      maxWidth: '500px',
      padding: '16px',
      fontSize: '14px',
      borderRadius: '8px',
    },
    success: {
      iconTheme: {
        primary: '#10b981',     // Couleur icône succès
        secondary: '#fff',
      },
    },
    error: {
      iconTheme: {
        primary: '#ef4444',     // Couleur icône erreur
        secondary: '#fff',
      },
    },
  }}
/>
```

## Migration depuis `alert()`

### Avant
```tsx
if (!formData.title) {
  alert("Veuillez remplir le titre");
  return;
}
```

### Après
```tsx
import { toastWarning } from '../utils/toast';

if (!formData.title) {
  toastWarning("Veuillez remplir le titre");
  return;
}
```

## Exemples dans le projet

### CreateAd.tsx
```tsx
import { toastWarning } from '../utils/toast';

// Validation
if (!formData.title || !formData.body || !formData.sector) {
  toastWarning("Veuillez remplir le titre, le texte et le secteur.");
  return;
}
```

### Admin.tsx
```tsx
import { toastError, toastSuccess } from '../utils/toast';

// Gestion d'erreur
try {
  await apiService.affiliates.update(aff.id, { active: newStatus });
  toastSuccess('Statut mis à jour avec succès');
} catch (error) {
  toastError('Erreur lors de la modification du statut');
}
```

### Settings.tsx
```tsx
import { toastError } from '../utils/toast';

// Gestion d'erreur
try {
  await downloadInvoice();
} catch {
  toastError(t('settings.billing.download_error'));
}
```

## Avantages par rapport aux alert() natives

1. **Non-bloquant**: L'utilisateur peut continuer à utiliser l'application
2. **Élégant**: Design moderne avec animations
3. **Personnalisable**: Facile à styliser avec Tailwind CSS
4. **Accessible**: ARIA labels inclus
5. **Stackable**: Plusieurs toasts peuvent s'empiler
6. **Mobile-friendly**: Responsive par défaut

## Dismiss (Fermeture manuelle)

```tsx
import { dismissToasts } from '../utils/toast';

// Fermer tous les toasts
dismissToasts();

// Ou via l'instance retournée
const toastId = toastSuccess('Message');
// Plus tard...
toast.dismiss(toastId);
```

## Support Dark Mode

Les toasts s'adaptent automatiquement au dark mode grâce aux classes Tailwind :

```tsx
className: 'bg-white dark:bg-gray-800 shadow-lg'
```

## Fichiers modifiés

1. **`utils/toast.ts`**: Système de toast personnalisé
2. **`App.tsx`**: Configuration du Toaster
3. **`pages/CreateAd.tsx`**: Remplacement des alert()
4. **`pages/Admin.tsx`**: Remplacement des alert()
5. **`pages/Settings.tsx`**: Remplacement des alert()

## Ressources

- [react-hot-toast Documentation](https://react-hot-toast.com/)
- [Tailwind CSS](https://tailwindcss.com/)
