# Données de test pour les endpoints API

## Users
- Admin: test-admin@example.com / Test1234!
- Admin 2: test-admin2@example.com / Test1234!
- Advertiser: test-advertiser@example.com / Test1234!

## Stats générales
- Total utilisateurs: ~12
- Total abonnés: 500
- Total annonces: ~50
- Total affiliations: 20
- Newsletter configs: 3
- Email providers: 4

## Endpoints à tester

### Auth
- POST /api/auth/login
- POST /api/auth/register
- POST /api/auth/logout

### Ads
- GET /api/ads
- GET /api/ads/:id
- POST /api/ads
- PUT /api/ads/:id
- DELETE /api/ads/:id

### Admin
- GET /api/admin/overview
- GET /api/admin/users
- PATCH /api/admin/users/:id
- GET /api/admin/stats

### Newsletters
- GET /api/newsletters/configs
- POST /api/newsletters/configs
- PATCH /api/newsletters/configs/:id
- GET /api/newsletters/jobs
- GET /api/newsletters/jobs/:id/html
- GET /api/newsletters/jobs/:id/export
- POST /api/newsletters/send

### Email Providers
- GET /api/email-providers
- POST /api/email-providers
- GET /api/email-providers/:id
- PATCH /api/email-providers/:id
- DELETE /api/email-providers/:id
- POST /api/email-providers/:id/test
- GET /api/email-providers/:id/stats

### Analytics
- GET /api/analytics/overview
- GET /api/analytics/newsletter/:jobId
