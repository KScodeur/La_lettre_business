# 🚀 Guide de Démarrage Rapide - Éditeur de Templates

**À lire en 5 minutes pour créer votre premier template de newsletter !**

---

## 🎯 Objectif

Créer un template de newsletter professionnel en quelques minutes sans coder.

---

## 📝 Étape 1 : Accéder à l'Éditeur

1. Connectez-vous à l'admin
2. Cliquez sur l'onglet **"Templates"**
3. Cliquez sur le bouton **"Créer un template"**

---

## 🎨 Étape 2 : Utiliser l'Éditeur WYSIWYG

### Interface

```
┌─────────────────────────────────────────────────────────┐
│  [Variables] [Aperçu]                            │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  Barre d'outils de formatage                            │
│  ────────────────────────────────────────────           │
│                                                           │
│  Zone d'édition (votre contenu ici)                     │
│                                                           │
│                                                           │
└─────────────────────────────────────────────────────────┘
│ 1234 caractères | 156 mots                              │
└─────────────────────────────────────────────────────────┘
```

### Outils Principaux

| Icône | Fonction | Raccourci |
|-------|----------|-----------|
| **B** | Gras | Ctrl+B |
| *I* | Italique | Ctrl+I |
| U | Souligné | Ctrl+U |
| ≡ | Alignement | - |
| ●○ | Listes | - |
| 🔗 | Lien | Ctrl+K |
| 🖼️ | Image | - |
| 📊 | Tableau | - |
| 📄 | Template prédéfini | - |

---

## 🔧 Étape 3 : Insérer des Variables

Les variables permettent d'afficher des données dynamiques dans vos newsletters.

### Comment faire :

1. Cliquez sur le bouton **"Variables"** en haut de l'éditeur
2. Choisissez une catégorie (Job, Contenu, Items, Abonné)
3. Cliquez sur une variable pour l'insérer

### Variables Essentielles

| Variable | À quoi ça sert |
|----------|---------------|
| `{{job.config.country}}` | Affiche "France", "Belgique"... |
| `{{#each items}}...{{/each}}` | Boucle sur les annonces |
| `{{title}}` | Titre de l'annonce (dans la boucle) |
| `{{body}}` | Description (dans la boucle) |
| `{{link}}` | Lien de tracking (dans la boucle) |
| `{{cta}}` | Texte du bouton (dans la boucle) |
| `{{imageUrl}}` | Image de l'annonce (dans la boucle) |

---

## 📋 Étape 4 : Utiliser un Template Prédéfini

Gagnez du temps avec les templates intégrés :

### Template 1 : Newsletter Classique

1. Cliquez dans la zone d'édition
2. Menu **Insert** → **Template**
3. Choisissez **"Newsletter Template de Base"**
4. Personnalisez les couleurs et le texte

### Template 2 : Grille 2 Colonnes

1. Cliquez dans la zone d'édition
2. Menu **Insert** → **Template**
3. Choisissez **"Grille 2 Colonnes"**
4. Adaptez selon vos besoins

---

## 💡 Étape 5 : Exemple Concret

### Créer un simple template :

```html
<table style="width: 100%; max-width: 600px;">
  <tr>
    <td style="background: #4F46E5; padding: 20px; text-align: center; color: white;">
      <h1>Newsletter {{job.config.country}}</h1>
    </td>
  </tr>
  <tr>
    <td style="padding: 20px;">
      <h2>Opportunités du jour</h2>

      <!-- Début de la boucle sur les annonces -->
      {{#each items}}
      <div style="border: 1px solid #ddd; padding: 16px; margin-bottom: 12px;">
        <h3>{{title}}</h3>

        <!-- Image si elle existe -->
        {{#if imageUrl}}
        <img src="{{imageUrl}}" style="max-width: 100%; border-radius: 8px; margin-bottom: 12px;" />
        {{/if}}

        <p>{{body}}</p>

        <a href="{{link}}" style="background: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
          {{cta}}
        </a>
      </div>
      {{/each}}
      <!-- Fin de la boucle -->

    </td>
  </tr>
  <tr>
    <td style="background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #64748b;">
      <p>Vous ne souhaitez plus recevoir nos emails ? <a href="#" style="color: #64748b;">Se désabonner</a></p>
    </td>
  </tr>
</table>
```

---

## 🎯 Étape 6 : Tester et Sauvegarder

### Prévisualisation

1. Cliquez sur **"Aperçu"** pour voir le rendu visuel
2. Cliquez sur **"Code"** pour voir/éditer le HTML source
3. Vérifiez les statistiques en bas (caractères, mots)

### Sauvegarder

1. Remplissez les champs :
   - **Nom** : "Newsletter France - Design Modern"
   - **Slug** : "newsletter-france-modern" (identifiant unique)
   - **Description** : "Template moderne pour les newsletters France"

2. Cliquez sur **"Créer"** (ou "Mettre à jour" si modification)

3. Activez le template en cliquant sur le bouton **"Activer"** dans la liste

---

## ⚡ Astuces Pro

### 1. Images Responsives

```html
<img src="{{imageUrl}}" style="max-width: 100%; height: auto; border-radius: 8px;" />
```

### 2. Boutons avec Couleurs au Survol

```html
<a href="{{link}}" style="
  background: #4F46E5;
  color: white;
  padding: 12px 24px;
  text-decoration: none;
  border-radius: 8px;
  display: inline-block;
  transition: background 0.3s;
">En savoir plus</a>
```

### 3. Sections Conditionnelles

```html
{{#if imageUrl}}
  <!-- Affiché seulement si l'image existe -->
  <img src="{{imageUrl}}" />
{{/if}}
```

### 4. Séparer Clients et Affiliations

```html
{{#each items}}
  {{#if (eq type 'CLIENT')}}
    <div style="border-left: 4px solid #4F46E5;">
      <h3>{{title}}</h3>
      <p>{{body}}</p>
    </div>
  {{/if}}
  {{#if (eq type 'AFFILIATE')}}
    <div style="border-left: 4px solid #10b981;">
      <h3>{{title}}</h3>
      <p>{{body}}</p>
    </div>
  {{/if}}
{{/each}}
```

### 5. Utiliser les Tableaux pour la Mise en Page

```html
<table style="width: 100%; border-collapse: collapse;">
  <tr>
    <td style="width: 50%; padding: 10px; vertical-align: top;">
      <!-- Colonne gauche -->
      <h3>Premium</h3>
      {{#each items}}
        {{#if (eq type 'CLIENT')}}
        <p>{{title}}</p>
        {{/if}}
      {{/each}}
    </td>
    <td style="width: 50%; padding: 10px; vertical-align: top;">
      <!-- Colonne droite -->
      <h3>Partenariats</h3>
      {{#each items}}
        {{#if (eq type 'AFFILIATE')}}
        <p>{{title}}</p>
        {{/if}}
      {{/each}}
    </td>
  </tr>
</table>
```

---

## 🔍 Checklist Avant Activation

- [ ] Template testé avec des données réelles
- [ ] Toutes les variables sont correctement fermées (`}}`)
- [ ] Les boucles `{{#each}}` ont un `{{/each}}`
- [ ] Les conditionnelles `{{#if}}` ont un `{{/if}}`
- [ ] Les images ont une taille max responsive
- [ ] Les liens incluent le tracking `{{link}}`
- [ ] Le design est cohérent sur mobile
- [ ] Le footer contient le lien de désabonnement
- [ ] Le slug est unique
- [ ] La description est claire

---

## 🆘 Problèmes Courants

### "Mon template ne s'affiche pas"

**Solution** : Vérifiez que vous avez activé le template (bouton "Activer" dans la liste)

### "Les variables ne sont pas remplacées"

**Solution** : Vérifiez la syntaxe :
- ✅ `{{title}}` (correct)
- ❌ `{title}` (incorrect - manquant un `{{`)
- ❌ `{{ title }}` (incorrect - pas d'espaces autorisés)

### "Les images ne s'affichent pas"

**Solution** :
1. Vérifiez que les annonces ont des images
2. Utilisez la conditionnelle `{{#if imageUrl}}` pour gérer les annonces sans image

### "Le design est cassé sur mobile"

**Solution** :
1. Utilisez des pourcentages au lieu de pixels fixes
2. Ajoutez `max-width: 100%` aux images
3. Testez sur un écran mobile

---

## 📚 En Savoir Plus

- **Documentation complète** : `docs/EDITEUR_TEMPLATE_WYSIWYG.md`
- **Liste des variables** : Bouton "Variables" dans l'éditeur
- **Templates Handlebars** : [https://handlebarsjs.com/guide/](https://handlebarsjs.com/guide/)

---

**Besoin d'aide ?** Contactez l'équipe technique ou consultez la documentation complète.

*Bon design ! 🎨*
