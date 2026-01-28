# Guide de Tests Fonctionnels - LLB-v2

**Objectif** : Valider toutes les fonctionnalités depuis le frontend
**Environnement** : Frontend application (http://localhost:3000 ou staging)
**Durée estimée** : 2-3 heures pour tests complets

---

## Pré-requis

### ✅ Avant de commencer
- [ ] Serveur frontend démarré
- [ ] Serveur backend démarré
- [ ] Base de données avec données de test
- [ ] Compte Stripe test configuré
- [ ] Navigateur avec DevTools ouverts (ongles Console et Network)

### 📦 Comptes de test à créer
- **Admin** : admin@test.com / Admin1234!
- **Advertiser** : user@test.com / User1234!
- **Guest** : (pas de compte, navigation anonyme)

### 🔧 Outils utiles
- DevTools Browser (F12)
- Redux DevTools (si app utilisé)
- React DevTools (optionnel)
- Postman/Insomnia (pour tester API directement si besoin)

---

## 1. AUTHENTIFICATION

### Test 1.1 - Inscription d'un nouvel utilisateur

**Scénario** : Créer un compte nouvel utilisateur

**Étapes** :
1. Ouvrir la page d'inscription `/register` ou `/signup`
2. Remplir le formulaire :
   - Email : `newuser@test.com`
   - Mot de passe : `Test1234!`
   - Confirmation mot de passe : `Test1234!`
   - Nom : "Test User"
   - (Autres champs requis)
3. Cliquer sur "S'inscrire" ou "Create account"

**Résultats attendus** :
- ✅ Redirection vers le dashboard ou page de confirmation
- ✅ Message de succès affiché
- ✅ Utilisateur connecté automatiquement
- ✅ Token JWT stocké (localStorage/cookie)

**À vérifier dans DevTools** :
- Console : Pas d'erreurs
- Network : Requête POST /register avec status 200/201
- Application/LocalStorage : Token JWT présent

---

### Test 1.2 - Connexion réussie

**Scénario** : Se connecter avec des identifiants valides

**Étapes** :
1. Ouvrir la page de login `/login`
2. Saisir email : `user@test.com`
3. Saisir mot de passe : `User1234!`
4. Cliquer sur "Se connecter"

**Résultats attendus** :
- ✅ Redirection vers le dashboard
- ✅ Message de bienvenue
- ✅ Utilisateur connecté (nom/email affiché)
- ✅ Accès aux pages protégées

**À vérifier** :
- Network : Requête POST /login avec status 200
- Headers : Authorization Bearer token ou cookie

---

### Test 1.3 - Connexion échouée (mauvais mot de passe)

**Scénario** : Tenter de se connecter avec un mauvais mot de passe

**Étapes** :
1. Aller sur `/login`
2. Saisir email : `user@test.com`
3. Saisir mot de passe : `WrongPassword123!`
4. Cliquer sur "Se connecter"

**Résultats attendus** :
- ❌ Pas de redirection
- ❌ Message d'erreur : "Email ou mot de passe incorrect"
- ❌ Pas de token stocké
- ❌ Toujours sur page login

**À vérifier** :
- Network : Requête POST /login avec status 401
- UI : Message d'erreur visible

---

### Test 1.4 - Déconnexion

**Scénario** : Se déconnecter de l'application

**Étapes** :
1. Être connecté
2. Cliquer sur le menu utilisateur/avatar
3. Cliquer sur "Déconnexion" ou "Logout"

**Résultats attendus** :
- ✅ Redirection vers page login ou home
- ✅ Token supprimé (localStorage/cookie)
- ✅ Plus accès aux pages protégées
- ✅ Message de déconnexion

**À vérifier** :
- Essayer d'accéder au dashboard → Redirection vers login

---

### Test 1.5 - Accès non autorisé (sans être connecté)

**Scénario** : Accéder à une page protégée sans être connecté

**Étapes** :
1. Se déconnecter
2. Tenter d'accéder directement à `/dashboard`
3. (Optionnel) Coller l'URL dans la barre d'adresse

**Résultats attendus** :
- ❌ Redirection automatique vers `/login`
- ❌ Message : "Veuillez vous connecter"
- ❌ Dashboard non accessible

---

### Test 1.6 - Reset mot de passe

**Scénario** : Demander une réinitialisation de mot de passe

**Étapes** :
1. Aller sur `/forgot-password`
2. Saisir email : `user@test.com`
3. Cliquer sur "Envoyer"
4. Vérifier l'email de test (console backend ou boîte mail)

**Résultats attendus** :
- ✅ Message : "Email envoyé"
- ✅ Email reçu avec lien de reset
- ✅ Lien fonctionnel vers page de reset

---

## 2. GESTION DU PROFIL UTILISATEUR

### Test 2.1 - Affichage du profil

**Scénario** : Voir ses informations personnelles

**Étapes** :
1. Se connecter en tant qu'utilisateur
2. Aller sur la page profil ou settings
3. Vérifier les informations affichées

**Résultats attendus** :
- ✅ Email correct
- ✅ Nom correct
- ✅ Solde de crédits affiché
- ✅ Informations entreprise (SIRET, adresse, TVA)

---

### Test 2.2 - Modification du profil

**Scénario** : Mettre à jour ses informations personnelles

**Étapes** :
1. Aller sur la page settings/profil
2. Modifier le nom : "Updated Name"
3. Modifier l'adresse : "123 New Street"
4. Modifier le SIRET : "123 456 789 00012"
5. Cliquer sur "Sauvegarder"

**Résultats attendus** :
- ✅ Message de succès : "Profil mis à jour"
- ✅ Informations modifiées affichées
- ✅ Changements persistents après rafraîchissement

**À vérifier** :
- Network : Requête PATCH/PUT /users ou /profile avec status 200

---

### Test 2.3 - Consultation des crédits

**Scénario** : Voir son solde de crédits

**Étapes** :
1. Se connecter
2. Aller sur le dashboard ou profil
3. Localiser l'affichage des crédits

**Résultats attendus** :
- ✅ Solde actuel affiché (ex: "15 crédits")
- ✅ Historique des crédits disponible
- ✅ Transactions liées visibles

---

### Test 2.4 - Consultation de l'historique des transactions

**Scénario** : Voir ses achats et consommations de crédits

**Étapes** :
1. Aller sur la page "Mes transactions" ou "Historique"
2. Vérifier la liste des transactions
3. Cliquer sur une transaction pour voir les détails

**Résultats attendus** :
- ✅ Liste de toutes les transactions
- ✅ Date, montant, type visible
- ✅ Statut (COMPLETED, PENDING, etc.)
- ✅ Possibilité de télécharger une facture (si implémenté)

---

## 3. CRUD ANNONCES

### Test 3.1 - Création d'une annonce (succès)

**Scénario** : Créer une nouvelle annonce avec tous les champs

**Étapes** :
1. Se connecter avec crédits > 0
2. Aller sur la page "Créer une annonce" (/create-ad ou /new-ad)
3. Remplir le formulaire :
   - Titre : "Test Ad 1"
   - Description : "This is a test ad"
   - Prix : "100"
   - Pays : "France"
   - Département : "75" (Paris)
   - Secteur d'activité : "Technology"
   - URL de l'annonce (si requis)
   - Image (upload ou URL)
4. Cliquer sur "Créer" ou "Publier"

**Résultats attendus** :
- ✅ Message de succès
- ✅ 1 crédit déduit du solde
- ✅ Annonce créée avec statut "PENDING" ou "DRAFT"
- ✅ Redirection vers la liste ou le détail de l'annonce
- ✅ Notification admin envoyée

**À vérifier** :
- Console : Pas d'erreurs
- Network : POST /ads avec status 201
- Solde de crédits : -1

---

### Test 3.2 - Création d'une annonce (sans crédit)

**Scénario** : Tenter de créer une annonce sans crédit

**Étapes** :
1. Se connecter avec un compte ayant 0 crédit
2. Aller sur la page de création d'annonce
3. Remplir le formulaire
4. Cliquer sur "Créer"

**Résultats attendus** :
- ❌ Message d'erreur : "Crédits insuffisants"
- ❌ Annonce non créée
- ❌ Proposition d'acheter des crédits (lien vers pricing)

**À vérifier** :
- Network : Requête bloquée ou status 403/400

---

### Test 3.3 - Liste des annonces

**Scénario** : Voir toutes ses annonces

**Étapes** :
1. Se connecter
2. Aller sur le dashboard ou "Mes annonces"
3. Vérifier la liste des annonces

**Résultats attendus** :
- ✅ Toutes les annonces de l'utilisateur affichées
- ✅ Statuts visibles (DRAFT, PENDING, PUBLISHED)
- ✅ Informations de base visibles (titre, date, statut)
- ✅ Pagination si beaucoup d'annonces

---

### Test 3.4 - Filtrage des annonces

**Scénario** : Filtrer la liste des annonces

**Étapes** :
1. Aller sur la page "Mes annonces"
2. Appliquer les filtres :
   - Statut : "PUBLISHED"
   - Pays : "France"
   - Secteur : "Technology"
3. Vérifier les résultats

**Résultats attendus** :
- ✅ Liste filtrée affichée
- ✅ Seules les annonces correspondantes visibles
- ✅ Compteur de résultats
- ✅ Possibilité de reset les filtres

---

### Test 3.5 - Détail d'une annonce

**Scénario** : Voir les détails d'une annonce

**Étapes** :
1. Dans la liste, cliquer sur une annonce
2. Vérifier la page de détail

**Résultats attendus** :
- ✅ Tous les champs affichés
- ✅ Statut visible
- ✅ Date de création visible
- ✅ Stats (clics, CTR) si publiée
- ✅ Boutons d'action (modifier, supprimer)

---

### Test 3.6 - Modification d'une annonce

**Scénario** : Éditer une annonce existante

**Étapes** :
1. Aller sur le détail d'une annonce
2. Cliquer sur "Modifier" ou "Edit"
3. Modifier le titre : "Updated Test Ad 1"
4. Modifier le prix : "150"
5. Cliquer sur "Sauvegarder"

**Résultats attendus** :
- ✅ Message de succès
- ✅ Modifications visibles dans le détail
- ✅ Liste mise à jour
- ✅ Date de modification mise à jour

**À vérifier** :
- Network : PATCH/PUT /ads/:id avec status 200

---

### Test 3.7 - Suppression d'une annonce

**Scénario** : Supprimer une annonce

**Étapes** :
1. Aller sur le détail d'une annonce
2. Cliquer sur "Supprimer" ou "Delete"
3. Confirmer dans la modal

**Résultats attendus** :
- ✅ Modal de confirmation affichée
- ✅ Après confirmation : message de succès
- ✅ Annonce supprimée de la liste
- ✅ Redirection vers la liste
- ❌ Plus accès au détail (404)

**À vérifier** :
- Network : DELETE /ads/:id avec status 200/204
- Essayer d'accéder à l'URL directe → 404

---

### Test 3.8 - Workflow de modération (ADMIN)

**Scénario** : Valider une annonce en tant qu'admin

**Étapes** :
1. Se connecter en tant qu'admin
2. Aller sur le dashboard admin ou liste des annonces
3. Trouver une annonce avec statut "PENDING"
4. Cliquer sur "Approuver" ou "Publier"
5. (Optionnel) Rejeter une annonce

**Résultats attendus** :
- ✅ Statut passe à "PUBLISHED"
- ✅ Notification utilisateur envoyée
- ✅ Annonce visible publiquement
- ✅ Historique de modération mis à jour

---

## 4. MONÉTISATION & PAIEMENT

### Test 4.1 - Affichage des packs

**Scénario** : Voir les packs disponibles

**Étapes** :
1. Aller sur la page `/pricing`
2. Vérifier l'affichage des packs

**Résultats attendus** :
- ✅ Tous les packs affichés
- ✅ Prix clairement visibles
- ✅ Features listées pour chaque pack
- ✅ Pack "Populaire" ou "Recommandé" identifié
- ✅ Boutons "Acheter" fonctionnels

---

### Test 4.2 - Achat de pack (Flow Stripe)

**Scénario** : Acheter un pack via Stripe

**Étapes** :
1. Aller sur `/pricing`
2. Choisir un pack (ex: 50 crédits)
3. Cliquer sur "Acheter"
4. Être redirigé vers Stripe Checkout
5. Remplir les informations de paiement (mode test)
   - Email : test@example.com
   - Carte : 4242 4242 4242 4242 (Stripe test card)
   - Expiration : n'importe quelle date future
   - CVC : 3 chiffres
6. Cliquer sur "Payer"
7. Être redirigé vers la page de succès

**Résultats attendus** :
- ✅ Redirection vers Stripe
- ✅ Paiement réussi en mode test
- ✅ Redirection vers page succès
- ✅ Crédits ajoutés au compte
- ✅ Transaction visible dans l'historique
- ✅ Email de confirmation (si configuré)

**À vérifier** :
- Network : Requêtes vers Stripe API
- Dashboard : Solde de crédits augmenté
- Historique : Nouvelle transaction COMPLETED

---

### Test 4.3 - Échec de paiement

**Scénario** : Tester un paiement échoué

**Étapes** :
1. Aller sur `/pricing`
2. Choisir un pack
3. Sur Stripe, utiliser une carte refusée :
   - Carte : 4000 0000 0000 0002 (card declined)
4. Tenter le paiement

**Résultats attendus** :
- ❌ Paiement refusé
- ❌ Message d'erreur Stripe affiché
- ❌ Pas de crédits ajoutés
- ❌ Transaction avec statut "FAILED" dans l'historique

---

### Test 4.4 - Application d'un code promo

**Scénario** : Appliquer un code promo lors de l'achat

**Étapes** :
1. Aller sur `/pricing`
2. Sélectionner un pack
3. Avant paiement, saisir un code promo (ex: "WELCOME10")
4. Cliquer sur "Appliquer"
5. Vérifier la réduction
6. Procéder au paiement

**Résultats attendus** :
- ✅ Code promo accepté
- ✅ Réduction appliquée (prix mis à jour)
- ✅ Paiement du montant réduit
- ✅ Crédits corrects ajoutés
- ✅ Promo tracée dans la transaction

---

### Test 4.5 - Upsell après création d'annonce

**Scénario** : Acheter une option premium après création

**Étapes** :
1. Créer une annonce standard
2. Après création, cliquer sur "Passer en premium" ou "Enhancer"
3. Vérifier la page upsell
4. Choisir l'option premium
5. Payer via Stripe

**Résultats attendus** :
- ✅ Page upsell affichée avec bénéfices
- ✅ Prix de l'upgrade visible
- ✅ Paiement Stripe fonctionnel
- ✅ Annonce passée en statut "PREMIUM"
- ✅ Fonctionnalités premium activées

---

### Test 4.6 - Annulation de paiement

**Scénario** : Annuler un paiement en cours

**Étapes** :
1. Aller sur `/pricing`
2. Sélectionner un pack
3. Sur Stripe, cliquer sur le bouton "Retour" ou fermer la popup
4. Vérifier le comportement

**Résultats attendus** :
- ✅ Retour à l'application
- ✅ Message : "Paiement annulé"
- ✅ Pas de crédits ajoutés
- ✅ Possibilité de réessayer

---

## 5. ANALYTICS & DASHBOARD

### Test 5.1 - Dashboard global

**Scénario** : Voir les statistiques globales

**Étapes** :
1. Se connecter
2. Aller sur le dashboard `/dashboard`
3. Vérifier les KPIs affichés

**Résultats attendus** :
- ✅ Total annonces
- ✅ Annonces publiées
- ✅ Annonces en attente
- ✅ Total clics
- ✅ CTR moyen
- ✅ Tendances visuelles (flèches haut/bas)

---

### Test 5.2 - Graphiques d'évolution

**Scénario** : Voir l'évolution des clics

**Étapes** :
1. Aller sur le dashboard ou analytics
2. Localiser le graphique d'évolution (area chart)
3. Vérifier les données affichées

**Résultats attendus** :
- ✅ Graphique affiché
- ✅ Dates sur l'axe X
- ✅ Clics sur l'axe Y
- ✅ Courbe d'évolution visible
- ✅ Tooltip au survol avec détails
- ✅ Responsive (adapté mobile/desktop)

---

### Test 5.3 - Analytics par annonce

**Scénario** : Voir les stats d'une annonce spécifique

**Étapes** :
1. Aller sur le détail d'une annonce publiée
2. Localiser la section analytics
3. Vérifier les données

**Résultats attendus** :
- ✅ Clics totaux
- ✅ Impressions
- ✅ CTR (Click-Through Rate)
- ✅ Évolution quotidienne
- ✅ Comparaison avec moyenne

---

### Test 5.4 - Filtres temporaires

**Scénario** : Filtrer les analytics par période

**Étapes** :
1. Aller sur la page analytics
2. Changer la période :
   - Derniers 7 jours
   - Derniers 30 jours
   - Derniers 90 jours
3. Vérifier les données mises à jour

**Résultats attendus** :
- ✅ Graphique mis à jour
- ✅ KPIs recalculés
- ✅ Dates correctes
- ✅ Pas d'erreurs console

---

### Test 5.5 - Top/Flop annonces

**Scénario** : Identifier les meilleures et moins bonnes annonces

**Étapes** :
1. Aller sur analytics ou dashboard
2. Chercher un classement (top annonces)
3. Vérifier l'ordre

**Résultats attendus** :
- ✅ Annonces triées par performance
- ✅ CTR visible pour chaque annonce
- ✅ Possibilité de cliquer pour voir le détail
- ✅ Identification rapide des best/flop performers

---

## 6. ROLES & PERMISSIONS

### Test 6.1 - Accès ADMIN (admin seulement)

**Scénario** : Accéder aux pages admin en tant qu'admin

**Étapes** :
1. Se connecter en tant qu'admin
2. Aller sur `/admin` ou `/dashboard/admin`
3. Vérifier les accès

**Résultats attendus** :
- ✅ Page admin accessible
- ✅ Liste de tous les utilisateurs visible
- ✅ Liste de toutes les annonces visible
- ✅ Actions de modération disponibles
- ✅ Stats globales accessibles

---

### Test 6.2 - Refus accès ADMIN (utilisateur normal)

**Scénario** : Tenter d'accéder aux pages admin sans être admin

**Étapes** :
1. Se connecter comme utilisateur simple
2. Tenter d'accéder à `/admin`
3. Vérifier le comportement

**Résultats attendus** :
- ❌ Accès refusé (403)
- ❌ Redirection ou message d'erreur
- ❌ Pas d'accès aux fonctionnalités admin

---

### Test 6.3 - Accès ADVERTISER

**Scénario** : Vérifier les accès d'un annonceur

**Étapes** :
1. Se connecter comme advertiser
2. Vérifier les accès autorisés

**Résultats attendus** :
- ✅ Dashboard accessible
- ✅ Création d'annonce accessible
- ✅ Ses propres annonces visibles
- ✅ Ses propres stats visibles
- ❌ Pas accès aux autres utilisateurs
- ❌ Pas accès admin global

---

### Test 6.4 - Accès GUEST (non connecté)

**Scénario** : Naviguer sans être connecté

**Étapes** :
1. Se déconnecter
2. Naviguer sur le site

**Résultats attendus** :
- ✅ Page home accessible
- ✅ Page pricing accessible
- ✅ Login/register accessibles
- ❌ Dashboard inaccessible (redirection)
- ❌ Création d'annonce inaccessible

---

## 7. TESTS CROSS-FONCTIONNELS

### Test 7.1 - Flow complet utilisateur

**Scénario** : Simuler le parcours complet d'un utilisateur

**Étapes** :
1. S'inscrire
2. Acheter des crédits
3. Créer une annonce
4. Attendre la validation (ou se connecter en admin pour valider)
5. Voir l'annonce publiée
6. Consulter ses analytics

**Résultats attendus** :
- ✅ Flow complet sans erreur
- ✅ Expérience utilisateur fluide
- ✅ Pas de bug bloquant

---

### Test 7.2 - Gestion d'erreur réseau

**Scénario** : Tester le comportement sans connexion

**Étapes** :
1. Ouvrir DevTools
2. Onglet Network → Choisir "Offline"
3. Tenter de créer une annonce
4. Remettre "Online"
5. Vérifier l'état

**Résultats attendus** :
- ✅ Message d'erreur réseau
- ✅ Pas de crash
- ✅ État cohérent après reconnexion

---

### Test 7.3 - Session expirée

**Scénario** : Tester le refresh token

**Étapes** :
1. Se connecter
2. Attendre l'expiration du token (ou le forcer dans DevTools)
3. Effectuer une action nécessitant l'auth
4. Vérifier le comportement

**Résultats attendus** :
- ✅ Refresh automatique si implémenté
- ✅ Ou redirection vers login
- ✅ Message explicite

---

## 8. TESTS UI/UX

### Test 8.1 - Responsive Design

**Scénario** : Tester sur différentes tailles d'écran

**Étapes** :
1. Ouvrir DevTools (F12)
2. Activer le mode responsive (Ctrl+Shift+M)
3. Tester différentes résolutions :
   - Mobile: 375x667 (iPhone)
   - Tablet: 768x1024 (iPad)
   - Desktop: 1920x1080

**Résultats attendus** :
- ✅ Layout adapté sur mobile
- ✅ Menu hamburger fonctionnel
- ✅ Tableaux scrollables ou adaptés
- ✅ Pas d'overflow horizontal
- ✅ Boutons accessibles

---

### Test 8.2 - Accessibilité

**Scénario** : Vérifier l'accessibilité de base

**Étapes** :
1. Naviguer au clavier (Tab)
2. Vérifier les contrastes
3. Vérifier les labels de formulaire

**Résultats attendus** :
- ✅ Navigation au clavier possible
- ✅ Focus visible sur les éléments interactifs
- ✅ Labels présents sur les champs
- ✅ Messages d'erreur lisibles

---

### Test 8.3 - Performance

**Scénario** : Vérifier les temps de chargement

**Étapes** :
1. Ouvrir DevTools → Onglet Performance
2. Enregistrer une navigation
3. Aller sur différentes pages
4. Arrêter l'enregistrement
5. Analyser

**Résultats attendus** :
- ✅ Chargement initial < 3 secondes
- ✅ Interactions < 500ms
- ✅ Pas de fuite mémoire
- ✅ Images optimisées

---

## 9. TESTS DE SÉCURITÉ (BASIC)

### Test 9.1 - XSS (Cross-Site Scripting)

**Scénario** : Tenter d'injecter du script

**Étapes** :
1. Créer une annonce avec :
   - Titre : `<script>alert('XSS')</script>`
   - Description : `<img src=x onerror=alert('XSS')>`
2. Sauvegarder
3. Voir l'annonce créée

**Résultats attendus** :
- ❌ Pas d'alerte JavaScript
- ✅ Texte affiché tel quel ou échappé
- ✅ Pas d'exécution de code

---

### Test 9.2 - Injection SQL (basique)

**Scénario** : Tenter une injection SQL

**Étapes** :
1. Dans un champ de recherche, saisir : `'; DROP TABLE users; --`
2. Soumettre
3. Vérifier que la base est intacte

**Résultats attendus** :
- ❌ Pas d'erreur SQL
- ✅ Recherche normale ou résultats vides
- ✅ Base de données intacte

---

### Test 9.3 - CSRF (Cross-Site Request Forgery)

**À vérifier** :
- ✅ Token CSRF présent sur les formulaires
- ✅ Headers de sécurité configurés
- ✅ Origin checking

---

## 10. CHECKLIST FINALE

### ✅ Fonctionnalités validées
- [ ] Authentification (login, register, logout)
- [ ] Gestion profil (éditer, voir crédits)
- [ ] CRUD annonces (créer, lire, modifier, supprimer)
- [ ] Modération (admin valide)
- [ ] Paiement Stripe (succès, échec)
- [ ] Codes promo
- [ ] Analytics (dashboard, graphiques)
- [ ] Rôles & permissions
- [ ] Responsive design
- [ ] Gestion d'erreurs

### 🐛 Bugs trouvés
- [ ] Liste des bugs identifiés avec gravité

### 💡 Améliorations suggérées
- [ ] Liste d'idées d'amélioration UX/UI
- [ ] Features manquantes ou à améliorer

### 📝 Notes générales
- [ ] Commentaires sur l'expérience globale
- [ ] Problèmes de performance rencontrés
- [ ] Suggestions techniques

---

## TEMPLATE DE RAPPORT DE TEST

```markdown
# Rapport de Test - [Date]

## Testeur : [Votre nom]
**Environnement** : [Local/Staging/Production]
**Durée** : [X heures]

## Résumé
- Tests effectués : X/50
- Tests réussis : X
- Tests échoués : X
- Bugs critiques : X

## Tests Réussis ✅
- [x] Test 1.1 - Inscription
- [x] Test 3.1 - Création annonce
...

## Tests Échoués ❌
- [ ] Test X.Y - [Nom du test]
  - **Attendu** : [Ce qui devrait arriver]
  - **Obtenu** : [Ce qui arrive]
  - **Screenshots** : [Pièces jointes]
  - **Console** : [Erreurs]

## Bugs Critiques 🐛
1. **[Titre du bug]**
   - Description : [Détails]
   - Étapes pour reproduire : [Steps]
   - Sévérité : [Critique/Majeur/Mineur]
   - Fichiers concernés : [Paths]

## Suggestions 💡
1. [Amélioration suggérée]

## Conclusion
[Commentaires généraux sur l'état du projet]
```

---

## CONSEILS POUR LES TESTS

### ✅ Bonnes pratiques
- Tester sur différents navigateurs (Chrome, Firefox, Safari)
- Tester en mode incognito pour éviter le cache
- Prendre des screenshots des bugs
- Noter les étapes exactes pour reproduire
- Tester avec des données réalistes

### 🚨 Points d'attention
- Vérifier les messages d'erreur utilisateurs
- Tester les cas limites (edge cases)
- Vérifier la cohérence des données
- Tester la charge si possible (plusieurs utilisateurs)

### 📱 Outils recommandés
- **Lighthouse** : Performance et accessibilité
- ** axe DevTools** : Accessibilité
- **React DevTools** : Inspecter composants
- **Postman** : Tester API directement

---

**Bon testing !** 🧪
