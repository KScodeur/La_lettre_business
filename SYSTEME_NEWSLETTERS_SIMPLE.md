# 📧 Système de Newsletters - Explication Simple

**Comprendre comment ça marche, sans être expert technique**

---

## 🎯 Le concept en une phrase

> **C'est un robot qui automatise l'envoi d'emails promotionnels personnalisés à des milliers de personnes, avec le bon contenu pour la bonne région.**

---

## 🔄 Le workflow complet (version simple)

Imaginez une **usine de journaux personnalisés** qui produit et distribue automatiquement des newsletters.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    USINE DE NEWSLETTERS AUTOMATISÉE                         │
└─────────────────────────────────────────────────────────────────────────────┘

  📅 CHAQUE HEURE (Scheduler)
         │
         ▼
  🔍 VÉRIFICATION : "Est-ce qu'une newsletter doit partir ?"
         │
         ├─── NON → On attend la prochaine heure
         │
         └─── OUI → On continue
                   │
                   ▼
  ┌──────────────────────────────────────────────┐
  │  1️⃣ SÉLECTION DU CONTENU                    │
  │  ───────────────────────────────────────────  │
  │  • Quelles annonces pour ce département ?    │
  │  • Quelles offres affiliées ?                │
  │  • Maximum 10 places dans la newsletter      │
  └──────────────────────────────────────────────┘
                   │
                   ▼
  ┌──────────────────────────────────────────────┐
  │  2️⃣ CRÉATION DU JOB                          │
  │  ───────────────────────────────────────────  │
  │  • Enregistrement en base de données         │
  │  • Statut: PENDING (en attente)              │
  │  • Liste des items sélectionnés             │
  └──────────────────────────────────────────────┘
                   │
                   ▼
  ┌──────────────────────────────────────────────┐
  │  3️⃣ MISE EN FILE D'ATTENTE (BullMQ)         │
  │  ───────────────────────────────────────────  │
  │  • Ajouté à la queue Redis                   │
  │  • Statut: QUEUED (dans la file)            │
  │  • Le Worker va le traiter bientôt           │
  └──────────────────────────────────────────────┘
                   │
                   ▼
  ┌──────────────────────────────────────────────┐
  │  4️⃣ TRAITEMENT PAR LE WORKER                 │
  │  ───────────────────────────────────────────  │
  │  • Statut: GENERATING (génération HTML)      │
  │  • Création du HTML de la newsletter         │
  │  • Sauvegarde du fichier HTML               │
  └──────────────────────────────────────────────┘
                   │
                   ▼
  ┌──────────────────────────────────────────────┐
  │  5️⃣ ENVOI AUX ABONNÉS                        │
  │  ───────────────────────────────────────────  │
  │  • Statut: SENDING (envoi en cours)          │
  │  • Envoi via SendGrid ou SMTP               │
  │  • Par lots de 100 abonnés                   │
  │  • Tracking automatique (ouvertures/clics)   │
  └──────────────────────────────────────────────┘
                   │
                   ▼
  ┌──────────────────────────────────────────────┐
  │  6️⃣ TERMINÉ                                   │
  │  ───────────────────────────────────────────  │
  │  • Statut: SENT (envoyé)                      │
  │  • Date d'envoi enregistrée                  │
  │  • Analytics disponibles                     │
  └──────────────────────────────────────────────┘
```

---

## 🏗️ Les composants expliqués simplement

### 1. **Scheduler** (Le chef d'orchestre)

**C'est quoi ?**
Un programme qui se réveille toutes les heures et demande : "Est-ce qu'il faut envoyer des newsletters maintenant ?"

**Comment ça marche ?**
```
Toutes les heures :
  Pour chaque pays configuré (France, Espagne...) :
    Pour chaque département :
      Est-ce que c'est l'heure d'envoi ?
        → OUI : Créer un job
        → NON : Rien à faire
```

**Exemple concret :**
- Configuration France : Tous les lundis à 9h
- Lundi 9h00 : Le scheduler se réveille → Crée un job pour chaque département français
- Lundi 10h00 : Le scheduler se réveille → Aucun job (pas l'heure)
- Mardi 9h00 : Le scheduler se réveille → Aucun job (pas le bon jour)

### 2. **BullMQ** (La file d'attente intelligente)

**C'est quoi ?**
Un système qui gère les tâches en arrière-plan sans bloquer le site.

**Analogie :**
Imaginez un **restaurant** :
- Les serveurs (frontend) prennent les commandes continuellement
- Les commandes sont envoyées à la cuisine (BullMQ)
- Les cuisiniers (workers) préparent les plats un par un
- Les serveurs continuent de travailler pendant que la cuisine cuit

**Pourquoi c'est utile ?**
- Si on doit envoyer 10,000 emails, le site ne se bloque pas
- Si un envoi échoue, il est automatiquement réessayé
- On peut voir toutes les tâches en attente

### 3. **Redis** (La mémoire ultra-rapide)

**C'est quoi ?**
Une base de données en mémoire qui stocke temporairement les tâches.

**Analogie :**
C'est comme un **tableau de commande** dans un restaurant :
- Les commandes sont écrites dessus
- Les cuisiniers les lisent rapidement
- Une fois le plat préparé, on l'efface

**Avantages :**
- Ultra-rapide (tout en mémoire)
- Si le serveur plante, on ne perd pas les tâches
- Permet de faire des traitements parallèles

### 4. **Worker** (L'exécuteur)

**C'est quoi ?**
Un programme qui tourne en permanence et exécute les tâches de la file.

**Son travail :**
```
Boucle infinie :
  1. Vérifier s'il y a une tâche dans la file
  2. Si oui :
     - Générer le HTML de la newsletter
     - Sauvegarder le fichier HTML
     - Envoyer aux abonnés
     - Marquer comme terminé
  3. Si non :
     - Attendre un peu
     - Recommencer
```

### 5. **Template HTML** (Le moule)

**C'est quoi ?**
Un modèle de newsletter avec des emplacements vides qu'on remplit.

**Analogie :**
C'est comme une **fiche de papier à lettres** :
- Le design est déjà fait (couleurs, mise en page)
- On change juste le contenu (annonces, images)
- Chaque newsletter est unique mais avec le même style

**Variables du template :**
```html
<h1>Newsletter {{country}} - {{department}}</h1>

{{#each items}}
  <h2>{{title}}</h2>
  <p>{{body}}</p>
  <img src="{{imageUrl}}" />
  <a href="{{link}}">{{cta}}</a>
{{/each}}
```

### 6. **Tracking** (Le mouchard invisible)

**Comment ça marche ?**

**Ouvertures :**
```html
<!-- Image invisible de 1x1 pixel -->
<img src="https://llb-v2.com/analytics/open/subscriber123/job456" />
```
Quand l'email est ouvert, l'image se charge depuis nos serveurs → On enregistre l'ouverture

**Clics :**
```
Lien original : https://monsite.com/offre
Lien tracké    : https://llb-v2.com/track/abc123?redirect=https://monsite.com/offre
```
Quand on clique : Passage par nos serveurs → On enregistre le clic → Redirection vers le vrai site

---

## 📊 Les statuts d'une newsletter

| Statut | Signification | Ce qui se passe |
|--------|---------------|-----------------|
| **PENDING** | En attente | Le job est créé, attend d'être traité |
| **QUEUED** | Dans la file | Le job est dans BullMQ, en attente du worker |
| **GENERATING** | En génération | Le worker crée le HTML |
| **SENDING** | Envoi en cours | Les emails sont en train d'être envoyés |
| **SENT** | Envoyé | Tous les emails sont partis |
| **FAILED** | Échoué | Une erreur s'est produite |

---

## 🎛️ Ce qu'on peut monitorer depuis le frontend

### 1. **Page Admin → Newsletters**

#### 📋 Liste des jobs
```
┌─────────────────────────────────────────────────────────────┐
│ ID        │ Pays  │ Dépt │ Statut  │ Date         │ Actions │
├─────────────────────────────────────────────────────────────┤
│ job-123   │ FR    │ 75   │ SENT    │ 2026-02-03   │ Voir    │
│ job-124   │ FR    │ 13   │ SENDING │ 2026-02-03   │ Voir    │
│ job-125   │ FR    │ 69   │ PENDING │ 2026-02-03   │ Voir    │
└─────────────────────────────────────────────────────────────┘
```

**Actions disponibles :**
- 👁️ Voir le contenu (HTML)
- 📥 Exporter le HTML
- 📊 Voir les statistiques

#### 📈 Statistiques d'un job
```
┌─────────────────────────────────────────────┐
│  Newsletter FR-75 #45                       │
├─────────────────────────────────────────────┤
│  📧 Emails envoyés     : 1,250              │
│  ✅ Ouvertures          : 850 (68%)          │
│  🖱️ Clics               : 212 (25%)          │
│  ❌ Erreurs             : 0                  │
├─────────────────────────────────────────────┤
│  📅 Envoyé le         : 03/02/2026 09:00    │
│  ⏱️ Temps de traitement : 45 secondes       │
└─────────────────────────────────────────────┘
```

#### 👥 Liste des abonnés qui ont ouvert
```
┌─────────────────────────────────────────────┐
│ Email                      │ Ouvert │ Clics │
├─────────────────────────────────────────────┤
│ jean.dupont@email.com      │ ✅     │ 2     │
│ marie.martin@email.com     │ ✅     │ 0     │
│ pierre.durand@email.com    │ ❌     │ -     │
└─────────────────────────────────────────────┘
```

### 2. **Page Admin → Newsletters → Configs**

Configuration des newsletters par pays :

```
┌──────────────────────────────────────────────┐
│ Pays     │ Fréquence  │ Jour  │ Heure │ Actif│
├──────────────────────────────────────────────┤
│ France   │ Hebdo.     │ Lundi │ 09:00 │ ✅  │
│ Espagne  │ Quotidien  │ -     │ 08:00 │ ✅  │
│ Italie   │ Mensuel    │ 15    │ 10:00 │ ❌  │
└──────────────────────────────────────────────┘
```

### 3. **Page Admin → Newsletters → Preview**

Générateur de preview pour tester :

```
┌──────────────────────────────────────────────┐
│  GÉNÉRATEUR DE PREVIEW                       │
├──────────────────────────────────────────────┤
│  Pays        : [France ▼]                   │
│  Département : [75 ▼]                        │
│                                              │
│  [Générer la preview]                        │
└──────────────────────────────────────────────┘
         ↓
┌──────────────────────────────────────────────┐
│  CONTENU DE LA PREVIEW                       │
├──────────────────────────────────────────────┤
│  • 3 annonces clientes                       │
│  • 2 offres affiliées                        │
│  • Template HTML appliqué                    │
│                                              │
│  [Exporter HTML] [Voir dans navigateur]      │
└──────────────────────────────────────────────┘
```

### 4. **BullBoard** (Interface de monitoring des jobs)

Une interface web pour voir tous les jobs BullMQ en temps réel :

```
┌──────────────────────────────────────────────┐
│  📊 BULLBOARD - Queue: newsletter-dispatch   │
├──────────────────────────────────────────────┤
│                                              │
│  ⏳ Waiting    : 0 jobs                      │
│  🔄 Active     : 1 job (en cours)            │
│  ✅ Completed  : 150 jobs                    │
│  ❌ Failed     : 0 jobs                      │
│  ⏸️ Delayed    : 0 jobs                      │
│                                              │
│  [Job en cours]                              │
│  ├─ ID: job-126                              │
│  ├─ Progress: 45% (562/1250 emails)          │
│  └─ Started: 2 min ago                       │
└──────────────────────────────────────────────┘
```

---

## 🔍 Points de contrôle pour les tests

### ✅ Checklist de surveillance

#### Phase de création
- [ ] Le job est créé dans la base de données
- [ ] Le statut est "PENDING"
- [ ] Les items sont correctement associés (annonces + affiliés)
- [ ] Le département et le pays sont corrects

#### Phase de file d'attente
- [ ] Le job apparaît dans BullMQ
- [ ] Le worker voit le job
- [ ] Aucune erreur de connexion Redis

#### Phase de génération
- [ ] Le HTML est généré correctement
- [ ] Le fichier HTML est sauvegardé
- [ ] Le template est appliqué
- [ ] Les images chargent
- [ ] Les liens sont corrects

#### Phase d'envoi
- [ ] Les emails partent
- [ ] Le bon provider est utilisé (SendGrid/SMTP)
- [ ] Les stats d'envoi sont correctes
- [ ] Le tracking est en place

#### Phase de monitoring
- [ ] Les ouvertures sont comptées
- [ ] Les clics sont comptés
- [ ] Le tableau de bord est à jour
- [ ] Les exports fonctionnent

---

## 📡 Les flux de données

```
┌────────────────────────────────────────────────────────────────────────────┐
│                          FLUX DE DONNÉES                                   │
└────────────────────────────────────────────────────────────────────────────┘

   BASE DE DONNÉES                    BULLMQ/REDIS                    EMAILS
   ┌──────────────┐                  ┌──────────┐                  ┌─────────┐
   │ NewsletterJob│ ────────────────>│  Queue   │ ────────────────> │SendGrid │
   │              │   Création job   │          │   Worker traite  │         │
   │ ┌──────────┐ │                  │ ┌──────┐ │                  │ ┌─────┐ │
   │ │ items    │ │                  │ │Job 1 │ │                  │ │Email│ │
   │ │  - Ad    │ │                  │ ├──────┤ │                  │ ├─────┤ │
   │ │  - Aff   │ │                  │ │Job 2 │ │                  │ │Email│ │
   │ └──────────┘ │                  │ ├──────┤ │                  │ ├─────┤ │
   └──────────────┘                  │ │Job 3 │ │                  │ │ ... │ │
                                   │ └──────┘ │                  │ └─────┘ │
                                   └──────────┘                  └─────────┘
                                         ↑
                                         │
                                   ┌──────────┐
                                   │  Worker  │
                                   │  (exécute│
                                   │  les jobs│
                                   └──────────┘
                                         │
                                         ▼
                                   ┌──────────────────┐
                                   │ ANALYTICS        │
                                   │ ┌──────────────┐ │
                                   │ │ Ouvertures   │ │
                                   │ │ Clics        │ │
                                   │ │ Performances │ │
                                   │ └──────────────┘ │
                                   └──────────────────┘
```

---

## 🎯 Résumé pour les tests

### Ce qu'il faut vérifier :

1. **Automatisation** : Le scheduler crée les jobs tout seul
2. **Sélection** : Les bonnes annonces sont choisies
3. **Génération** : Le HTML est correct
4. **Envoi** : Les emails partent
5. **Tracking** : Les stats sont enregistrées
6. **Monitoring** : On peut voir tout depuis l'admin

### Ce qu'on peut voir depuis le frontend :

✅ Liste des newsletters envoyées
✅ Statistiques (ouvertures, clics)
✅ Contenu HTML de chaque newsletter
✅ Liste des abonnés et leurs actions
✅ Configuration par pays
✅ Preview des futures newsletters
✅ BullBoard pour les jobs en temps réel

---

**Date de création :** 2026-02-03
**Version :** 1.0
