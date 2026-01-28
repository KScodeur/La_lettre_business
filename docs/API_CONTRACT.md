# API Contract (v1)

## Auth

### POST /auth/login
**Body**
```json
{
  "email": "user@company.com",
  "password": "••••••••"
}
```

**Response**
```json
{
  "token": "jwt",
  "user": {
    "id": "uuid",
    "email": "user@company.com",
    "name": "Jean Dupont",
    "role": "ADVERTISER",
    "credits": 3
  }
}
```

### POST /auth/register
**Body**
```json
{
  "email": "user@company.com",
  "password": "••••••••",
  "name": "Jean Dupont"
}
```

### POST /auth/logout

### POST /auth/refresh

## Users

### GET /users/me
**Response**
```json
{
  "id": "uuid",
  "email": "user@company.com",
  "name": "Jean Dupont",
  "role": "ADVERTISER",
  "credits": 3,
  "companyName": "Dupont Solutions",
  "vatNumber": "FR123456789",
  "status": "ACTIVE"
}
```

### PATCH /users/me
**Body**
```json
{
  "name": "Jean Dupont",
  "companyName": "Dupont Solutions",
  "vatNumber": "FR123456789"
}
```

### GET /admin/users

### PATCH /admin/users/:id/status
**Body**
```json
{
  "status": "BANNED"
}
```

## Ads

### GET /ads
**Query params**
`status`, `country`, `department`, `sector`

### POST /ads
**Body**
```json
{
  "title": "Bureaux Chartrons",
  "body": "Bureaux rénovés, fibrés, prêts à l'emploi.",
  "department": "33 - Gironde",
  "sector": "Immobilier",
  "country": "France",
  "ctaText": "En savoir plus",
  "targetUrl": "https://example.com",
  "startDate": "2025-05-01",
  "endDate": "2025-05-31"
}
```

### PATCH /ads/:id

### DELETE /ads/:id

### POST /ads/:id/upgrade-premium

## Packs & Payments

### GET /packs

### POST /checkout/pack
**Body**
```json
{
  "packId": "uuid",
  "promoCode": "WELCOME20"
}
```

### POST /checkout/upsell
**Body**
```json
{
  "adId": "uuid"
}
```

### POST /webhooks/stripe

## Promos

### GET /promos

### POST /promos

### PATCH /promos/:id

### DELETE /promos/:id

### POST /promos/verify
**Body**
```json
{
  "code": "WELCOME20"
}
```

## Newsletters

### GET /newsletters/configs

### PATCH /newsletters/configs/:id

### POST /newsletters/preview
**Body**
```json
{
  "departmentCode": "33",
  "country": "France"
}
```

### POST /newsletters/send

### GET /newsletters/:jobId/html
**Query**
- `subscriberId` (optional) : subscriber UUID, used to wrapp links/unsubscribe for personalization

**Notes**
- Admin auth required (same guards as `/newsletters/send`).

**Response**
```json
{
  "html": "<html>…</html>"
}
```

### GET /newsletters/jobs

## Affiliates

### GET /affiliates

### POST /affiliates

### PATCH /affiliates/:id

### DELETE /affiliates/:id

## Analytics

### GET /analytics/overview

### GET /analytics/ads/:id
