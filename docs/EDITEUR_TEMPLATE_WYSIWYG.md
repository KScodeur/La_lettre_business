# 🎨 Éditeur WYSIWYG de Templates de Newsletters

**Date d'implémentation :** 2026-01-29
**Composant :** `components/TemplateEditor.tsx`
**Statut :** ✅ IMPLEMENTÉ

---

## 📋 Vue d'ensemble

Un éditeur WYSIWYG professionnel basé sur **TinyMCE** pour créer et modifier des templates de newsletters HTML sans coder. L'éditeur inclut :

- ✅ Éditeur visuel拖放 (drag & drop)
- ✅ Système de templates prédéfinis
- ✅ Gestion des variables Handlebars
- ✅ Aide contextuelle sur les variables
- ✅ Prévisualisation en temps réel
- ✅ Mode Code pour les ajustements avancés
- ✅ Statistiques en temps réel (caractères, mots)

---

## 🚀 Fonctionnalités

### 1. Éditeur TinyMCE Complet

**Barre d'outils principale :**
- Formatage de texte (gras, italique, souligné, barré)
- Alignement (gauche, centre, droite, justifié)
- Listes (puces et numéros)
- Insertion de liens, images, médias
- Tableaux avec éditeur visuel
- Blocs de code avec coloration syntaxique
- Templates HTML prédéfinis
- Mode plein écran
- Prévisualisation

**Barre d'outils rapide :**
- Formatage rapide sur la sélection
- Insertion rapide d'images et tableaux

### 2. Système de Variables Handlebars

L'éditeur intègre un système complet de gestion des variables utilisables dans les templates :

#### Variables Job (données du job newsletter)
- `{{job.id}}` - ID unique du job
- `{{job.scheduledAt}}` - Date programmée d'envoi
- `{{job.status}}` - Statut du job
- `{{job.config.country}}` - Pays de la newsletter

#### Variables Content (contenu par défaut)
- `{{content}}` - Contenu HTML par défaut

#### Variables Items (boucle sur les annonces)
- `{{#each items}}...{{/each}}` - Boucle sur les items
- `{{title}}` - Titre de l'item (dans la boucle)
- `{{body}}` - Description de l'item (dans la boucle)
- `{{link}}` - Lien de tracking (dans la boucle)
- `{{cta}}` - Texte du bouton CTA (dans la boucle)
- `{{imageUrl}}` - URL de l'image (dans la boucle)
- `{{type}}` - Type d'item (CLIENT/AFFILIATE)

#### Variables Subscriber (abonné)
- `{{subscriberId}}` - ID de l'abonné

#### Conditionnelles Handlebars
- `{{#if imageUrl}}...{{/if}}` - Conditionnelle
- `{{#each items}}...{{/each}}` - Boucle

### 3. Templates Prédéfinis

L'éditeur inclut 2 templates prédéfinis :

#### Template 1 : Newsletter de Base
Structure classique avec :
- Header avec branding
- Zone de contenu principale
- Boucle sur les items
- Footer avec lien de désabonnement

#### Template 2 : Grille 2 Colonnes
Layout alternatif avec :
- Header
- Contenu sur 2 colonnes
- Boucle d'items dans la colonne gauche
- Colonne droite pour contenu supplémentaire

### 4. Aide Contextuelle

Bouton **"Variables"** qui affiche :
- Liste organisée par catégories (Job, Contenu, Items, Abonné)
- Description de chaque variable
- Exemple d'utilisation
- **Clic pour insérer** directement dans l'éditeur

### 5. Mode Code / Aperçu

Basculer entre :
- **Mode Aperçu** : Éditeur WYSIWYG TinyMCE
- **Mode Code** : Éditeur de code source HTML

### 6. Statistiques en Temps Réel

Compteurs en bas de l'éditeur :
- Nombre de caractères
- Nombre de mots

---

## 📖 Utilisation

### Dans l'Admin Panel

1. **Accéder aux templates**
   - Menu Admin → Section "Templates dynamiques"
   - Cliquer sur "Créer un template"

2. **Utiliser l'éditeur**
   - Cliquer sur le bouton **"Variables"** pour voir les variables disponibles
   - Cliquer sur une variable pour l'insérer au curseur
   - Utiliser la barre d'outils pour formater le contenu
   - Utiliser les templates prédéfinis (menu "Insert" → "Template")

3. **Prévisualiser**
   - Basculer en mode Code pour voir le HTML
   - Vérifier les statistiques (caractères, mots)

4. **Sauvegarder**
   - Remplir le nom, slug et description
   - Cliquer sur "Créer" ou "Mettre à jour"

---

## 🎯 Exemples d'Utilisation

### Exemple 1 : Template Simple

```html
<table style="width: 100%; max-width: 600px;">
  <tr>
    <td style="background: #4F46E5; padding: 20px; text-align: center;">
      <h1 style="color: white;">Newsletter {{job.config.country}}</h1>
    </td>
  </tr>
  <tr>
    <td style="padding: 20px;">
      {{#each items}}
      <div style="margin-bottom: 16px;">
        <h3>{{title}}</h3>
        <p>{{body}}</p>
        <a href="{{link}}">{{cta}}</a>
      </div>
      {{/each}}
    </td>
  </tr>
</table>
```

### Exemple 2 : Avec Image Conditionnelle

```html
{{#each items}}
<div style="border: 1px solid #ddd; padding: 16px;">
  <h3>{{title}}</h3>
  {{#if imageUrl}}
  <img src="{{imageUrl}}" style="max-width: 100%;" />
  {{/if}}
  <p>{{body}}</p>
  <a href="{{link}}" style="background: #4F46E5; color: white; padding: 8px 16px; text-decoration: none; border-radius: 4px;">
    {{cta}}
  </a>
</div>
{{/each}}
```

### Exemple 3 : Template Multi-Colonnes

```html
<table style="width: 100%;">
  <tr>
    <td style="width: 50%; padding: 10px;">
      <h2>Opportunités Premium</h2>
      {{#each items}}
        {{#if type}}
        {{#if (eq type 'CLIENT')}}
        <div style="margin-bottom: 12px;">
          <strong>{{title}}</strong><br/>
          <a href="{{link}}">{{cta}}</a>
        </div>
        {{/if}}
        {{/if}}
      {{/each}}
    </td>
    <td style="width: 50%; padding: 10px;">
      <h2>Partenariats</h2>
      {{#each items}}
        {{#if (eq type 'AFFILIATE')}}
        <div style="margin-bottom: 12px;">
          <strong>{{title}}</strong><br/>
          <a href="{{link}}">{{cta}}</a>
        </div>
        {{/if}}
      {{/each}}
    </td>
  </tr>
</table>
```

---

## 🔧 Personnalisation

### Changer la clé API TinyMCE

Actuellement configuré en mode "no-api-key". Pour la production :

1. Obtenir une clé API sur [https://www.tiny.cloud/](https://www.tiny.cloud/)
2. Modifier `components/TemplateEditor.tsx` :

```typescript
<Editor
  apiKey="VOTRE_CLE_API_ICI"
  // ...
/>
```

### Ajouter des Templates Personnalisés

Modifier le tableau `templates` dans l'init de TinyMCE :

```typescript
templates: [
  {
    title: 'Mon Template Personnalisé',
    description: 'Description de mon template',
    content: '<html>...</html>',
  },
  // ...
],
```

### Ajouter des Variables Personnalisées

Modifier `TEMPLATE_VARIABLES` dans `components/TemplateEditor.tsx` :

```typescript
const TEMPLATE_VARIABLES: TemplateVariable[] = [
  // ... variables existantes
  {
    name: '{{maVariable}}',
    description: 'Description de ma variable',
    example: 'exemple',
    category: 'job', // ou 'content', 'items', 'subscriber'
  },
];
```

---

## 🎨 Styles et Apparence

L'éditeur utilise les styles Tailwind CSS du projet :

- **Couleurs** : Palette Slate/Indigo cohérente avec le reste de l'admin
- **Arrondis** : `rounded-xl` pour les contours
- **Ombres** : `shadow-sm` pour la profondeur
- **Espacement** : Espace uniforme avec `space-y-*`

### Personnaliser les couleurs

Modifier les classes Tailwind dans `components/TemplateEditor.tsx` :

```typescript
// Par exemple, pour changer le bleu indigo par du violet
// Remplacer 'bg-indigo-50' par 'bg-purple-50'
// Remplacer 'text-indigo-600' par 'text-purple-600'
```

---

## 📱 Compatibilité

### Navigateurs supportés
- ✅ Chrome/Edge (dernières 2 versions)
- ✅ Firefox (dernières 2 versions)
- ✅ Safari (dernières 2 versions)
- ✅ Opéra (dernières 2 versions)

### Templates Handlebars
- ✅ `{{variable}}` - Variables simples
- ✅ `{{#each}}...{{/each}}` - Boucles
- ✅ `{{#if}}...{{/if}}` - Conditionnelles
- ✅ `{{#unless}}...{{/unless}}` - Négations

---

## 🐛 Dépannage

### L'éditeur ne s'affiche pas

**Vérifier :**
1. Que TinyMCE est installé : `npm list @tinymce/tinymce-react`
2. Que l'import est correct dans `Admin.tsx`
3. La console du navigateur pour les erreurs

**Solution :**
```bash
npm install @tinymce/tinymce-react
```

### Les variables ne s'insèrent pas

**Vérifier :**
1. Que l'éditeur TinyMCE est initialisé
2. Que le curseur est dans la zone d'édition
3. La console pour les erreurs JavaScript

**Solution :**
Cliquer dans la zone d'édition avant de cliquer sur une variable.

### Le mode Code ne fonctionne pas

**Vérifier :**
1. Que le state `showPreview` est correctement géré
2. Que la valeur `value` est passée au composant

---

## 📚 Ressources

- **TinyMCE Documentation** : [https://www.tiny.cloud/docs/](https://www.tiny.cloud/docs/)
- **Handlebars Documentation** : [https://handlebarsjs.com/guide/](https://handlebarsjs.com/guide/)
- **Projet LLB-v2** : `/var/www/html/LLB-v2`

---

## 🔄 Évolutions Futures

### Améliorations possibles

1. **Prévisualisation réelle avec données**
   - Remplacer les variables par des données de test
   - Voir le rendu final exact

2. **Galerie de templates**
   - Plus de templates prédéfinis
   - Catégorisation par type d'usage

3. **Validation**
   - Vérifier que toutes les variables sont fermées
   - Détecter les variables inconnues

4. **Export/Import**
   - Exporter un template en fichier HTML
   - Importer un template depuis un fichier

5. **Historique des versions**
   - Voir les versions précédentes d'un template
   - Restaurer une version antérieure

---

*Document généré automatiquement - 2026-01-29*
