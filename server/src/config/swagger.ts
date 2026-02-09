/**
 * Configuration Swagger pour la documentation API
 *
 * Cette configuration définit les métadonnées de l'API et les options
 * de génération de la documentation à partir des annotations JSDoc.
 */

import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'LLB-v2 API Documentation',
      version: '2.0.0',
      description: `
        API pour la plateforme LLB-v2 - Gestion d'annonces B2B avec newsletters automatisées.

        ## Authentification

        La plupart des endpoints nécessitent une authentification via JWT token.

        **Méthodes d'authentification :**
        - Header Authorization: \`Bearer YOUR_TOKEN\`
        - Cookie: \`authToken=YOUR_TOKEN\` (httpOnly)

        ## Rate Limiting

        - Routes générales: 1000 requêtes / 15 minutes
        - Routes admin: 300 requêtes / 60 minutes
        - Routes sensibles (login): 5 requêtes / 15 minutes

        ## Codes d'erreur

        - \`400\` - Requête invalide
        - \`401\` - Non authentifié
        - \`403\` - Accès refusé (permissions insuffisantes)
        - \`404\` - Ressource non trouvée
        - \`409\` - Conflit (ressource déjà existante)
        - \`429\` - Trop de requêtes (rate limit)
        - \`500\` - Erreur serveur interne
      `,
      contact: {
        name: 'LLB Team',
        email: 'support@llb-v2.com',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:4000',
        description: 'Serveur de développement',
      },
      {
        url: process.env.PROD_API_URL || 'https://api.llb-v2.com',
        description: 'Serveur de production',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtenu via /auth/login ou /auth/register',
        },
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'authToken',
          description: 'Cookie httpOnly contenant le JWT token',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Message d\'erreur',
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: {
                    type: 'string',
                  },
                  message: {
                    type: 'string',
                  },
                },
              },
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              description: 'ID unique de l\'utilisateur',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Adresse email de l\'utilisateur',
            },
            name: {
              type: 'string',
              description: 'Nom complet de l\'utilisateur',
            },
            role: {
              type: 'string',
              enum: ['USER', 'ADMIN'],
              description: 'Rôle de l\'utilisateur',
            },
            credits: {
              type: 'number',
              description: 'Crédits disponibles pour l\'utilisateur',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Date de création du compte',
            },
          },
        },
        NewsletterConfig: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            country: {
              type: 'string',
              description: 'Code pays (ex: FR, US)',
            },
            frequency: {
              type: 'string',
              enum: ['daily', 'weekly', 'monthly'],
              description: 'Fréquence d\'envoi',
            },
            day: {
              type: 'string',
              nullable: true,
              description: 'Jour d\'envoi (pour weekly/monthly)',
            },
            time: {
              type: 'string',
              description: 'Heure d\'envoi (format HH:MM)',
            },
            timezone: {
              type: 'string',
              description: 'Timezone (ex: Europe/Paris)',
            },
            active: {
              type: 'boolean',
              description: 'Statut d\'activation',
            },
          },
        },
        Subscriber: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            email: {
              type: 'string',
              format: 'email',
            },
            country: {
              type: 'string',
            },
            departmentCode: {
              type: 'string',
            },
            status: {
              type: 'string',
              enum: ['ACTIVE', 'UNSUBSCRIBED', 'BOUNCED'],
            },
            subscribedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Ad: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            title: {
              type: 'string',
            },
            description: {
              type: 'string',
            },
            price: {
              type: 'number',
            },
            country: {
              type: 'string',
            },
            department: {
              type: 'string',
            },
            status: {
              type: 'string',
              enum: ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED'],
            },
            isPremium: {
              type: 'boolean',
            },
            userId: {
              type: 'string',
              format: 'uuid',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/*.ts', './src/routes/**/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
