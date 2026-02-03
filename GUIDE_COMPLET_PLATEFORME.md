# 📘 Guide Complet de la Plateforme LLB-v2

**Pour tout comprendre sans être expert technique**

---

## 🎯 Introduction : Qu'est-ce que LLB-v2 ?

LLB-v2 est une **place de marché numérique** qui connecte trois types d'utilisateurs :

1. **Les annonceurs** - Veulent promouvoir leurs produits/services localement
2. **Les abonnés** - Recevoient des newsletters avec des offres pertinentes
3. **L'administrateur** - Gère la plateforme et modère le contenu

Imaginez un **journal local gratuit** qui arrive chaque semaine dans votre boîte mail, mais 100% personnalisé selon votre département et vos intérêts !

---

## 🏠 Les différents utilisateurs

### 1. L'Annonceur (Entreprise/Commerçant)

**C'est quoi son but ?**
Il veut que son offre soit vue par des clients potentiels dans sa zone géographique.

**Ce qu'il peut faire :**
- Créer des annonces pour ses produits/services
- Choisir le département de diffusion
- Acheter des crédits pour publier
- Suivre les performances de ses annonces

**Exemple concret :**
> Marie, propriétaire d'un salon de coiffure à Bordeaux, veut promouvoir sa nouvelle offre " Coupe + Coloration à 89€ ". Elle crée une annonce, sélectionne le département de la Gironde (33), et son offre apparaîtra dans la newsletter de tous les abonnés de Gironde.

### 2. L'Abonné (Particulier)

**C'est quoi son but ?**
Il reçoit des offres pertinentes sans avoir à chercher.

**Ce qu'il reçoit :**
- Un email hebdomadaire avec des offres de sa région
- Des offres ciblées selon ses intérêts
- Des promotions exclusives

**Exemple concret :**
> Thomas habite à Lyon et s'est inscrit aux newsletters. Chaque semaine, il reçoit un email avec 5-10 offres de sa région : un restaurant qui propose un menu du midi, une salle de sport avec une offre découverte, un garage qui fait la promo sur les vidanges, etc.

### 3. L'Administrateur

**C'est quoi son but ?**
Assurer le bon fonctionnement de la plateforme et la qualité du contenu.

**Ce qu'il fait :**
- Modère les annonces avant publication
- Gère les utilisateurs (bannir, activer)
- Configure les newsletters
- Suit les statistiques de la plateforme

---

## 🔄 Les processus de la plateforme

### Processus 1 : Création et publication d'une annonce

#### 📝 Version simple (pour l'utilisateur)

**Étape 1 : Inscription**
L'annonceur crée son compte avec ses informations professionnelles (nom de l'entreprise, SIRET, etc.).

**Étape 2 : Achat de crédits**
Il achète un pack de crédits :
- Pack Découverte : 50€ pour 10 annonces
- Pack Pro : 150€ pour 50 annonces
- Pack Business : 300€ pour 150 annonces

**Étape 3 : Création de l'annonce**
Il remplit un formulaire simple :
- Titre de l'offre
- Description
- Prix
- Image
- Département(s) concerné(s)
- Date de début et de fin

**Étape 4 : Modération**
L'annonce passe en statut "En attente". L'administrateur vérifie que :
- Le contenu est approprié
- L'offre est réelle
- Les informations sont complètes

**Étape 5 : Publication**
Une fois validée, l'annonce est :
- Ajoutée à la base de données
- Prête à être incluse dans les newsletters
- Visible sur le tableau de bord de l'annonceur

**Étape 6 : Diffusion**
L'annonce est automatiquement intégrée dans les newsletters du département sélectionné.

**Étape 7 : Suivi**
L'annonceur peut voir :
- Combien de personnes ont vu son annonce
- Combien ont cliqué
- Le taux de clic (CTR)

#### 🔧 Version technique simplifiée

| Étape | Ce qui se passe techniquement |
|-------|-------------------------------|
| Inscription | Le formulaire envoie les données au serveur qui les enregistre dans la base de données PostgreSQL après vérification |
| Achat de crédits | Stripe sécurise le paiement, le serveur crédite le compte de l'utilisateur et enregistre la transaction |
| Création | Les données sont envoyées via API, validées, et stockées avec le statut "DRAFT" (brouillon) |
| Modération | L'annonce passe en "PENDING". L'admin la voit dans son interface et peut l'approuver ou la rejeter |
| Publication | Si approuvée, le statut passe à "PUBLISHED" et l'annonce est marquée comme prête à diffuser |
| Diffusion | Un algorithme sélectionne les annonces à inclure dans chaque newsletter selon le département |
| Suivi | Chaque email contient des liens de tracking invisibles qui comptent les ouvertures et clics |

---

### Processus 2 : Le système de Newsletters

#### 📧 Version simple (pour l'utilisateur)

**C'est quoi une newsletter ?**
C'est un email automatique envoyé chaque semaine aux abonnés d'un département, contenant :
- Des annonces de ce département
- Des offres affiliées (promotionsnationales)
- Un contenu éditorial

**Comment ça marche ?**

1. **Configuration**
   L'admin définit pour chaque département :
   - La fréquence d'envoi (hebdomadaire, mensuelle)
   - Le jour et l'heure d'envoi
   - Le modèle d'email (template)

2. **Sélection du contenu**
   Le système choisit automatiquement :
   - 5 à 10 annonces locales du département
   - 2 à 3 offres affiliées pertinentes
   - Un mélange équilibré pour ne pas favoriser une annonce

3. **Génération de l'email**
   Le système crée l'email en HTML :
   - Il prend le template (design de base)
   - Il insère le contenu sélectionné
   - Il ajoute les images et les liens
   - Il personnalise avec le nom du destinataire

4. **Envoi**
   L'email est envoyé à tous les abonnés du département :
   - Via SendGrid (service d'envoi d'emails)
   - À l'heure programmée
   - Avec un système de file d'attente pour ne pas surcharger le serveur

5. **Suivi**
   Le système mesure :
   - Combien d'emails ont été ouverts
   - Combien de clics sur chaque annonce
   - Le taux d'engagement

**Exemple concret :**
> L'admin a configuré la newsletter du département 75 (Paris) pour être envoyée tous les mardis à 9h.
>
> Le mardi matin, le système :
> - Regarde toutes les annonces actives pour le 75
> - Sélectionne les 8 plus pertinentes
> - Ajoute 3 offres affiliées (type Vinted, ManoMano)
> - Génère l'email HTML
> - L'envoie aux 12,500 abonnés de Paris
> - Suit combien ont ouvert et cliqué

#### 🔧 Version technique simplifiée

| Concept | Explication simple |
|---------|-------------------|
| **Scheduler** | Un "robot" qui se réveille toutes les heures pour vérifier s'il faut envoyer des newsletters |
| **BullMQ** | Une file d'attente intelligente qui gère les tâches en arrière-plan sans bloquer le site |
| **Redis** | Une mémoire ultra-rapide qui stocke temporairement les tâches à faire |
| **Template HTML** | Un modèle comme une "fiche de papier à lettres" où on change juste le contenu |
| **Tracking** | Des liens invisibles qui redirigent vers le vrai site en passant par nos serveurs pour compter les clics |
| **Job** | Une tâche à faire (ex: "envoyer 12,500 emails") |

**Le workflow technique :**

```
1. Scheduler (toutes les heures)
   ↓
2. Check : "Est-ce qu'une newsletter doit partir maintenant ?"
   ↓ OUI
3. Création d'un "Job" dans BullMQ
   ↓
4. Le Job est exécuté par un "Worker"
   ↓
5. Sélection des annonces (requête SQL)
   ↓
6. Génération du HTML (remplacement des variables)
   ↓
7. Découpage en lots de 100 emails
   ↓
8. Envoi via SendGrid (100 par 100)
   ↓
9. Enregistrement des statistiques
```

---

### Processus 3 : Le système de Paiement

#### 💳 Version simple (pour l'utilisateur)

**Comment acheter des crédits ?**

1. L'utilisateur va sur la page "Tarifs"
2. Il choisit un pack :
   - Pack Découverte : 50€ (10 crédits = 10 annonces)
   - Pack Pro : 150€ (50 crédits)
   - Pack Business : 300€ (150 crédits)

3. Il clique sur "Acheter"
4. Il est redirigé vers Stripe (paiement sécurisé)
5. Il entre ses coordonnées bancaires
6. Le paiement est validé
7. Ses crédits apparaissent instantanément sur son compte

**Comment les crédits sont utilisés ?**

- **1 crédit = 1 annonce publiée**
- Les crédits sont débités quand l'annonce est VALIDÉE par l'admin
- Si l'annonce est refusée, le crédit n'est PAS débité
- L'utilisateur peut voir son solde à tout moment

**Promotions :**

- **Codes promo** : L'admin peut créer des codes pour offrir des réductions
  - Type PERCENT : "-20% sur votre commande"
  - Type FIXED : "-10€ sur votre commande"
  - Type CREDIT_BONUS : "+5 crédits offerts"

#### 🔧 Version technique simplifiée

| Étape | Ce qui se passe |
|-------|----------------|
| Panier | Les informations sont stockées temporairement (URL, prix, pack choisi) |
| Redirection Stripe | L'utilisateur est envoyé sur un site sécurisé de paiement |
**Paiement | Stripe vérifie la carte, prélève l'argent, et envoie une confirmation |
| Webhook | Notre serveur reçoit la confirmation de manière sécurisée |
| Crédit du compte | Le serveur ajoute les crédits au compte utilisateur dans la base de données |
| Transaction | La transaction est enregistrée pour l'historique |

**C'est quoi un Webhook ?**

Imaginez que Stripe appelle notre serveur pour dire : "Hé, le paiement de Marie est validé !". C'est comme un appel téléphonique automatique entre serveurs.

---

### Processus 4 : La modération des annonces

#### 👮 Version simple (pour l'utilisateur)

**Pourquoi modérer ?**

Pour garantir la qualité du contenu et éviter :
- Les arnaques
- Les contenus illégaux
- Les informations fausses
- Le spam

**Le workflow :**

1. **Soumission** - L'annonceur crée son annonce et clique "Publier"
2. **Notification** - L'admin reçoit un email (ou voit une notification sur son dashboard)
3. **Validation** - L'admin vérifie l'annonce :
   - Le titre est clair
   - L'image est appropriée
   - La description est honnête
   - Les informations sont complètes
4. **Décision** :
   - ✅ **Approuver** → L'annonce est publiée
   - ❌ **Refuser** → L'annonce est rejetée (l'annonceur peut la modifier)
   - 📅 **Programmer** → L'annonce sera publiée à une date future

**Exemple de modération :**

> ❌ **Annonce refusée** :
> Titre : "DEVENEZ RICHE EN 2 JOURS !!!"
> Raison : Titre trompeur, promesse irréaliste

> ✅ **Annonce approuvée** :
> Titre : "Salon de coiffure - Offre découverte couleur à 49€"
> Raison : Titre clair, offre réelle et honnête

#### 🔧 Version technique simplifiée

**Les statuts d'une annonce :**

| Statut | Signification | Action possible |
|--------|---------------|-----------------|
| DRAFT | Brouillon, pas encore soumis | L'annonceur peut modifier |
| PENDING | En attente de validation | L'admin doit décider |
| PUBLISHED | Validée et diffusée | Plus de modifications possibles |
| REJECTED | Refusée | L'annonceur peut modifier et resoumettre |
| SCHEDULED | Programmée pour plus tard | Sera publiée automatiquement |

**Le système de notifications :**

Quand une annonce est soumise :
1. La base de données enregistre le statut "PENDING"
2. Un compteur sur le dashboard de l'admin s'incrémente
3. L'annonce apparaît dans la liste "À modérer"
4. L'email de notification est envoyé (optionnel)

---

### Processus 5 : Le suivi et les statistiques

#### 📊 Version simple (pour l'utilisateur)

**Pourquoi suivre les performances ?**

Pour savoir :
- Si une annonce fonctionne bien
- Combien de clients potentiels l'ont vue
- Si le retour sur investissement est bon

**Les métriques disponibles :**

Pour l'annonceur :
- **Impressions** : Combien de fois l'annonce a été affichée
- **Clics** : Combien de personnes ont cliqué sur l'annonce
- **CTR (Click-Through Rate)** : Pourcentage de personnes qui ont cliqué
  - Exemple : 1000 impressions, 50 clics = 5% de CTR

Pour l'admin :
- **Nombre total d'annonces** (actives, en attente, refusées)
- **Taux de remplissage par département** (combien d'annonces pour chaque département)
- **Revenus générés** (ventes de crédits)
- **Performance des newsletters** (taux d'ouverture, taux de clic)

**Export des données :**

L'admin peut exporter :
- En **CSV** : Pour ouvrir dans Excel
- En **PDF** : Pour imprimer ou partager

#### 🔧 Version technique simplifiée

**Comment les clics sont comptés ?**

1. Dans l'email, chaque lien est spécial : `https://llb-v2.com/track?id=12345`
2. Quand quelqu'un clique :
   - Notre serveur reçoit la demande
   - Il enregistre le clic dans la base de données
   - Il redirige vers le vrai site de l'annonceur
3. L'utilisateur ne voit rien de spécial, tout est transparent

**Comment les ouvertures sont comptées ?**

1. L'email contient une image invisible de 1x1 pixel
2. Quand l'email est ouvert, l'image se charge depuis nos serveurs
3. On enregistre l'ouverture

⚠️ **Note** : Certains utilisateurs bloquent les images, donc les ouvertures sont une estimation, pas un chiffre exact.

---

### Processus 6 : L'Upsell (Vente additionnelle)

#### 💰 Version simple (pour l'utilisateur)

**C'est quoi l'upsell ?**

Ce sont des options supplémentaires proposées lors de l'achat de crédits pour augmenter la visibilité.

**Exemple d'upsell : "Premium Boost"**

Prix : 29€ supplémentaires

Avantages :
- L'annonce est toujours en **première position** dans les newsletters
- Badge "Premium" visible sur l'annonce
- Diffusion dans **2 départements** au lieu de 1

**Comment ça marche ?**

1. L'utilisateur achète un pack de crédits
2. Après le paiement, il voit une page avec des offres additionnelles
3. Il peut ajouter "Premium Boost" pour 29€
4. S'il accepte, son annonce est prioritaire

#### 🔧 Version technique simplifiée

**Le funnel d'upsell :**

```
Achat pack → Redirection page Stripe → Paiement validé
                                              ↓
                                    Redirection page "Merci"
                                              ↓
                                    Affichage de l'offre Premium
                                              ↓
                                    L'utilisateur clique "Ajouter"
                                              ↓
                                    Nouveau paiement Stripe de 29€
                                              ↓
                                    Mise à jour du compte utilisateur
```

---

## 🏗️ L'architecture technique expliquée simplement

### Frontend vs Backend

| Frontend | Backend |
|----------|---------|
| C'est ce que vous voyez | C'est ce qui fait le travail |
| Les boutons, les formulaires, les couleurs | Les calculs, les enregistrements, les envois d'emails |
| Sur votre ordinateur | Sur un serveur (ordinateur puissant) |
| Comme le visage d'une personne | Comme le cerveau qui pense |
| React (langage) | Node.js (langage) |

### La Base de Données

**C'est quoi ?**

Imaginez un **géant classeur Excel** sur un serveur qui stocke toutes les informations :

| Table | Ce qu'elle contient |
|-------|---------------------|
| users | Marie, Thomas, Pierre... |
| ads | "Offre coiffure Bordeaux", "Menu du midi Lyon"... |
| newsletters | "Newsletter Paris #45", "Newsletter Lyon #12"... |
| transactions | "Marie a payé 50€", "Thomas a payé 150€"... |
| credits | "Marie a 8 crédits restants"... |

**Comment ça marche ?**

Quand vous cherchez quelque chose :
- Vous demandez : "Montre-moi les annonces de Gironde"
- La base de données répond instantanément : "Voici les 23 annonces"
- C'est comme un système de recherche ultra-rapide

### L'API (Interface de Programmation)

**C'est quoi ?**

Un **traducteur** entre le frontend et le backend.

**Exemple :**

```
Frontend : "Je veux les annonces de Gironde"
                 ↓
           API traduit en :
                 ↓
Backend : "SELECT * FROM ads WHERE department = '33'"
                 ↓
           API traduit la réponse en :
                 ↓
Frontend : "Voici les annonces en format JSON"
```

**C'est quoi JSON ?**

Un format de texte que les ordinateurs comprennent facilement :

```json
{
  "annonces": [
    {
      "titre": "Salon de coiffure",
      "prix": 49,
      "ville": "Bordeaux"
    }
  ]
}
```

### Le système de files d'attente (BullMQ)

**Pourquoi en avoir besoin ?**

Imaginez que vous devez envoyer 100,000 emails :
- Sans file d'attente : Le site est bloqué pendant l'envoi
- Avec file d'attente : Le site continue de fonctionner, les emails partent en arrière-plan

**Analogie :**

C'est comme une **cuisine de restaurant** :
- Les serveurs (frontend) prennent les commandes
- Ils les donnent à la cuisine (backend)
- Les cuisiniers préparent les plats (jobs) les uns après les autres
- Les serveurs continuent de travailler pendant que la cuisine cuit

---

## 🔒 La sécurité

### Comment les données sont protégées ?

**1. Les mots de passe**
- Ne sont JAMAIS stockés en clair
- Sont "hashés" (transformés en chaînes illisibles)
- Exemple : "password123" → "$2b$10$xYz123..."

**2. La connexion**
- Utilise des tokens JWT (JSON Web Tokens)
- C'est comme un badge d'accès temporaire
- Quand vous vous connectez, vous recevez un badge
- À chaque requête, vous montrez votre badge
- Le badge expire après un certain temps

**3. Le paiement**
- Les coordonnées bancaires ne sont JAMAIS stockées sur nos serveurs
- Tout passe par Stripe (sécurisé bancaire)
- Nous recevons juste une confirmation "Paiement OK"

**4. La modération**
- Tous les contenus sont vérifiés avant publication
- Protection contre les injections de code
- Limitation des requêtes (rate limiting)

---

## 🚀 Le futur de la plateforme

### Fonctionnalités possibles

1. **Application mobile** - Pour gérer ses annonces partout
2. **IA intégrée** - Suggestion automatique de titres et descriptions
3. **Plus de pays** - Extension européenne (Espagne, Italie, Allemagne)
4. **Chat instantané** - Contact direct avec les annonceurs
5. **Système d'avis** - Notes et commentaires sur les annonceurs
6. **Programme de parrainage** - Gagner des crédits en invitant des amis

### Améliorations techniques

1. **Dashboard monitoring** - Visualiser la santé du serveur en temps réel
2. **Tests automatisés** - Vérifier automatiquement que tout fonctionne
3. **Documentation utilisateur** - Guides pour les utilisateurs finaux
4. **Internationalisation** - Traduction en plusieurs langues
5. **Performance** - Optimisation pour charger plus vite

---

## 📚 Glossaire

| Mot | Signification simple |
|-----|---------------------|
| **Frontend** | Partie visible d'un site web |
| **Backend** | Partie invisible qui fait le travail |
| **API** | Traducteur entre frontend et backend |
| **Base de données** | Grand classeur numérique |
| **Server** | Ordinateur puissant qui stocke et traite les données |
| **Cloud** | Des serveurs accessibles via internet |
| **JWT Token** | Badge d'accès temporaire |
| **Webhook** | Appel automatique entre deux serveurs |
| **BullMQ** | Système de file d'attente pour les tâches |
| **Redis** | Mémoire ultra-rapide pour stocker temporairement |
| **Prisma** | Traducteur entre notre code et la base de données |
| **Stripe** | Service de paiement sécurisé |
| **SendGrid** | Service d'envoi d'emails en masse |
| **CTR** | Click-Through Rate (taux de clic) |
| **Impression** | Affichage d'une annonce |
| **Upsell** | Vente additionnelle |
| **Newsletter** | Email envoyé régulièrement à des abonnés |
| **Modération** | Validation du contenu avant publication |
| **Template** | Modèle de document |
| **HTML** | Langage pour créer des pages web |
| **JSON** | Format de texte pour échanger des données |
| **SQL** | Langage pour parler à la base de données |

---

## 🎓 Conclusion

LLB-v2 est une plateforme **complexe mais simple à utiliser** qui connecte :
- Des entreprises qui veulent promouvoir leurs offres
- Des particuliers qui veulent découvrir des bonnes affaires
- Un administrateur qui garantit la qualité

**Techniquement**, c'est une architecture moderne avec :
- React pour l'interface utilisateur
- Node.js pour le traitement des données
- PostgreSQL pour le stockage
- BullMQ pour les tâches en arrière-plan
- Stripe pour les paiements sécurisés
- SendGrid pour l'envoi d'emails

**Fonctionnellement**, c'est un système qui permet de :
- Créer des annonces locales
- Les diffuser via newsletters ciblées
- Suivre les performances
- Gérer les paiements

---

**Document créé pour les utilisateurs non-techniques qui veulent comprendre comment fonctionne LLB-v2**

**Version :** 1.0
**Date :** 2026-02-03
