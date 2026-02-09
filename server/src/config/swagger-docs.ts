/**
 * DOCUMENTATION SWAGGER - ROUTES D'AUTHENTIFICATION
 *
 * Ce fichier contient la documentation Swagger pour toutes les routes d'authentification.
 * Les annotations JSDoc ci-dessous doivent être ajoutées aux routes correspondantes.
 */

/**
 * @swagger
 * /auth/csrf:
 *   get:
 *     summary: Récupérer le token CSRF
 *     tags: [Auth]
 *     description: Retourne un token CSRF pour protéger les requêtes sensibles
 *     responses:
 *       200:
 *         description: Token CSRF généré avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 csrfToken:
 *                   type: string
 *                   description: Token CSRF à utiliser dans les headers
 */

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Connexion utilisateur
 *     tags: [Auth]
 *     description: Authentifie un utilisateur avec email et mot de passe
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Adresse email de l'utilisateur
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: Mot de passe de l'utilisateur
 *                 example: password123
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         headers:
 *           Set-Cookie:
 *             description: Cookie httpOnly avec le JWT token
 *             schema:
 *               type: string
 *               example: authToken=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; Path=/; HttpOnly; SameSite=lax
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Identifiants invalides
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               message: "Invalid credentials"
 *       429:
 *         description: Trop de tentatives de connexion
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               message: "Too many login attempts. Please try again later."
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Inscription d'un nouvel utilisateur
 *     tags: [Auth]
 *     description: Crée un nouveau compte utilisateur
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Adresse email de l'utilisateur
 *                 example: newuser@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: Mot de passe (minimum 8 caractères)
 *                 example: password123
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 description: Nom complet de l'utilisateur
 *                 example: John Doe
 *     responses:
 *       201:
 *         description: Compte créé avec succès
 *         headers:
 *           Set-Cookie:
 *             description: Cookie httpOnly avec le JWT token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       409:
 *         description: Email déjà utilisé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               message: "Email already in use"
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Déconnexion utilisateur
 *     tags: [Auth]
 *     description: Supprime le cookie d'authentification
 *     responses:
 *       204:
 *         description: Déconnexion réussie (pas de contenu)
 *         headers:
 *           Set-Cookie:
 *             description: Cookie supprimé
 *             schema:
 *               type: string
 *               example: authToken=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT
 */

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Rafraîchir le token d'authentification
 *     tags: [Auth]
 *     description: Génère un nouveau JWT token pour l'utilisateur connecté
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Token rafraîchi avec succès
 *         headers:
 *           Set-Cookie:
 *             description: Nouveau cookie httpOnly avec le JWT token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *       401:
 *         description: Non authentifié ou token invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /auth/request-reset:
 *   post:
 *     summary: Demander une réinitialisation de mot de passe
 *     tags: [Auth]
 *     description: Envoie un email avec un token de réinitialisation
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Adresse email de l'utilisateur
 *                 example: user@example.com
 *     responses:
 *       200:
 *         description: Demande traitée (même si email n'existe pas)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *                 token:
 *                   type: string
 *                   description: Token de réinitialisation (en dev uniquement)
 *       429:
 *         description: Trop de tentatives
 */

/**
 * @swagger
 * /auth/reset:
 *   post:
 *     summary: Réinitialiser le mot de passe
 *     tags: [Auth]
 *     description: Réinitialise le mot de passe avec un token valide
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *                 minLength: 10
 *                 description: Token de réinitialisation reçu par email
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: Nouveau mot de passe
 *     responses:
 *       200:
 *         description: Mot de passe réinitialisé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *       400:
 *         description: Token invalide ou expiré
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * ********************************************************************
 * DOCUMENTATION SWAGGER - ROUTES NEWSLETTERS
 * ********************************************************************
 */

/**
 * @swagger
 * /newsletters/configs:
 *   get:
 *     summary: Lister toutes les configurations de newsletters
 *     tags: [Newsletters]
 *     description: Récupère la liste des configurations par pays (Admin uniquement)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Liste des configurations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/NewsletterConfig'
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes (Admin requis)
 */

/**
 * @swagger
 * /newsletters/configs/{id}:
 *   patch:
 *     summary: Mettre à jour une configuration de newsletter
 *     tags: [Newsletters]
 *     description: Modifie les paramètres d'une newsletter (Admin uniquement)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: ID de la configuration
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               frequency:
 *                 type: string
 *                 enum: [daily, weekly, monthly]
 *               day:
 *                 type: string
 *                 nullable: true
 *                 description: Jour d'envoi (ex: "Monday", null pour daily)
 *               time:
 *                 type: string
 *                 description: Heure d'envoi (format HH:MM)
 *                 example: "09:00"
 *               timezone:
 *                 type: string
 *                 description: Timezone
 *                 example: "Europe/Paris"
 *               active:
 *                 type: boolean
 *                 description: Statut d'activation
 *     responses:
 *       200:
 *         description: Configuration mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NewsletterConfig'
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes
 *       404:
 *         description: Configuration non trouvée
 */

/**
 * @swagger
 * /newsletters/preview:
 *   post:
 *     summary: Prévisualiser le contenu d'une newsletter
 *     tags: [Newsletters]
 *     description: Génère une prévisualisation des annonces qui seront incluses (Admin uniquement)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - departmentCode
 *               - country
 *             properties:
 *               departmentCode:
 *                 type: string
 *                 minLength: 2
 *                 description: Code du département (ex: "75", "13")
 *                 example: "75"
 *               country:
 *                 type: string
 *                 minLength: 2
 *                 description: Code pays (ex: "FR", "US")
 *                 example: "FR"
 *     responses:
 *       200:
 *         description: Liste des éléments de la newsletter
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 oneOf:
 *                   - type: object
 *                     properties:
 *                       type:
 *                         type: string
 *                         enum: [CLIENT]
 *                       ad:
 *                         $ref: '#/components/schemas/Ad'
 *                   - type: object
 *                     properties:
 *                       type:
 *                         type: string
 *                         enum: [AFFILIATE]
 *                       affiliate:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           url:
 *                             type: string
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes
 */

/**
 * ********************************************************************
 * DOCUMENTATION SWAGGER - ROUTES SUBSCRIBERS
 * ********************************************************************
 */

/**
 * @swagger
 * /subscribers:
 *   get:
 *     summary: Lister les abonnés
 *     tags: [Subscribers]
 *     description: Récupère la liste des abonnés avec pagination (Admin uniquement)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Numéro de page
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Nombre d'éléments par page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, UNSUBSCRIBED, BOUNCED]
 *         description: Filtrer par statut
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *         description: Filtrer par pays
 *     responses:
 *       200:
 *         description: Liste des abonnés
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Subscriber'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes
 */

/**
 * @swagger
 * /subscribers/{id}:
 *   get:
 *     summary: Récupérer un abonné
 *     tags: [Subscribers]
 *     description: Récupère les détails d'un abonné par son ID
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Détails de l'abonné
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Subscriber'
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes
 *       404:
 *         description: Abonné non trouvé
 */

/**
 * @swagger
 * /subscribers/{id}:
 *   delete:
 *     summary: Supprimer un abonné
 *     tags: [Subscribers]
 *     description: Supprime un abonné (Admin uniquement)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       204:
 *         description: Abonné supprimé
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes
 *       404:
 *         description: Abonné non trouvé
 */

/**
 * ********************************************************************
 * DOCUMENTATION SWAGGER - ROUTES ADS (Annonces)
 * ********************************************************************
 */

/**
 * @swagger
 * /ads:
 *   get:
 *     summary: Lister les annonces
 *     tags: [Ads]
 *     description: Récupère la liste des annonces avec filtres et pagination
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *         description: Filtrer par pays
 *       - in: query
 *         name: department
 *         schema:
 *           type: string
 *         description: Filtrer par département
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, SCHEDULED, ARCHIVED]
 *         description: Filtrer par statut
 *       - in: query
 *         name: isPremium
 *         schema:
 *           type: boolean
 *         description: Filtrer les annonces premium
 *     responses:
 *       200:
 *         description: Liste des annonces
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Ad'
 *                 pagination:
 *                   type: object
 *       401:
 *         description: Non authentifié
 */

/**
 * @swagger
 * /ads/{id}:
 *   get:
 *     summary: Récupérer une annonce
 *     tags: [Ads]
 *     description: Récupère les détails d'une annonce
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Détails de l'annonce
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ad'
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Annonce non trouvée
 */

/**
 * @swagger
 * /ads:
 *   post:
 *     summary: Créer une annonce
 *     tags: [Ads]
 *     description: Crée une nouvelle annonce
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *               - price
 *               - country
 *               - department
 *             properties:
 *               title:
 *                 type: string
 *                 description: Titre de l'annonce
 *               description:
 *                 type: string
 *                 description: Description détaillée
 *               price:
 *                 type: number
 *                 description: Prix de l'annonce
 *               country:
 *                 type: string
 *                 description: Code pays
 *               department:
 *                 type: string
 *                 description: Code département
 *               isPremium:
 *                 type: boolean
 *                 description: Annonce premium
 *               status:
 *                 type: string
 *                 enum: [DRAFT, PUBLISHED, SCHEDULED, ARCHIVED]
 *                 description: Statut de l'annonce
 *     responses:
 *       201:
 *         description: Annonce créée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ad'
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 */

/**
 * @swagger
 * /ads/{id}:
 *   patch:
 *     summary: Mettre à jour une annonce
 *     tags: [Ads]
 *     description: Modifie une annonce existante
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               status:
 *                 type: string
 *                 enum: [DRAFT, PUBLISHED, SCHEDULED, ARCHIVED]
 *               isPremium:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Annonce mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ad'
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Pas autorisé à modifier cette annonce
 *       404:
 *         description: Annonce non trouvée
 */

/**
 * @swagger
 * /ads/{id}:
 *   delete:
 *     summary: Supprimer une annonce
 *     tags: [Ads]
 *     description: Supprime une annonce
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       204:
 *         description: Annonce supprimée
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Pas autorisé à supprimer cette annonce
 *       404:
 *         description: Annonce non trouvée
 */

/**
 * ********************************************************************
 * DOCUMENTATION SWAGGER - ROUTES USERS
 * ********************************************************************
 */

/**
 * @swagger
 * /users/me:
 *   get:
 *     summary: Récupérer le profil utilisateur
 *     tags: [Users]
 *     description: Retourne les informations de l'utilisateur connecté
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Profil utilisateur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       401:
 *         description: Non authentifié
 */

/**
 * @swagger
 * /users/me:
 *   patch:
 *     summary: Mettre à jour le profil utilisateur
 *     tags: [Users]
 *     description: Modifie les informations de l'utilisateur connecté
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 description: Nouveau nom
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Nouvel email
 *     responses:
 *       200:
 *         description: Profil mis à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 *       409:
 *         description: Email déjà utilisé
 */

/**
 * ********************************************************************
 * DOCUMENTATION SWAGGER - ROUTES ADMIN
 * ********************************************************************
 */

/**
 * @swagger
 * /admin/stats:
 *   get:
 *     summary: Statistiques du tableau de bord
 *     tags: [Admin]
 *     description: Statistiques globales de la plateforme (Admin uniquement)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Statistiques
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalUsers:
 *                   type: integer
 *                   description: Nombre total d'utilisateurs
 *                 totalAds:
 *                   type: integer
 *                   description: Nombre total d'annonces
 *                 totalSubscribers:
 *                   type: integer
 *                   description: Nombre total d'abonnés
 *                 activeNewsletters:
 *                   type: integer
 *                   description: Nombre de newsletters actives
 *                 adsThisMonth:
 *                   type: integer
 *                   description: Annonces créées ce mois
 *                 subscribersThisMonth:
 *                   type: integer
 *                   description: Nouveaux abonnés ce mois
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes (Admin requis)
 */

/**
 * @swagger
 * /admin/users:
 *   get:
 *     summary: Lister tous les utilisateurs
 *     tags: [Admin]
 *     description: Liste tous les utilisateurs avec pagination (Admin uniquement)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [USER, ADMIN]
 *         description: Filtrer par rôle
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Rechercher par email ou nom
 *     responses:
 *       200:
 *         description: Liste des utilisateurs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *                 pagination:
 *                   type: object
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Permissions insuffisantes
 */

/**
 * ********************************************************************
 * HEALTH CHECK ENDPOINTS
 * ********************************************************************
 */

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check basique
 *     tags: [Health]
 *     description: Vérifie si le serveur est en ligne
 *     responses:
 *       200:
 *         description: Serveur en ligne
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 */

/**
 * @swagger
 * /readyz:
 *   get:
 *     summary: Readiness check
 *     tags: [Health]
 *     description: Vérifie si le serveur est prêt (connexion BDD)
 *     responses:
 *       200:
 *         description: Serveur prêt
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ready"
 *       503:
 *         description: Serveur non prêt (erreur BDD)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

export {};
