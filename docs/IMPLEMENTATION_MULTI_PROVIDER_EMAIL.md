# Système Multi-Provider d'Emails - Guide d'Implémentation

## 📋 Vue d'ensemble

Ce document décrit l'implémentation complète d'un système multi-provider pour l'envoi d'emails newsletters, permettant de choisir entre différents fournisseurs (SendGrid, SMTP personnalisé, Webhook, Export HTML) avec gestion automatique du fallback.

---

## 🎯 Objectifs

1. **Provider-agnostic** : Le système doit pouvoir utiliser n'importe quel provider d'envoi
2. **Fallback automatique** : En cas d'échec, essayer le provider suivant
3. **Configuration flexible** : Ajouter/modifier des providers via l'interface admin
4. **Logging complet** : Traçabilité de tous les envois
5. **Export HTML** : Générer des newsletters pour usage externe

---

## 📅 État d'avancement

| Tâche | Statut | Priorité |
|-------|--------|----------|
| 1. Modèles Prisma | ✅ Terminé | P0 |
| 2. Service de sélection | ⏳ À faire | P0 |
| 3. Refactor emailService | ⏳ À faire | P0 |
| 4. Routes API | ⏳ À faire | P1 |
| 5. Composants Frontend | ⏳ À faire | P1 |
| 6. Logique de fallback | ⏳ À faire | P0 |
| 7. Export HTML | ⏳ À faire | P1 |

---

## 📦 TÂCHE 1 : Modèles Prisma ✅ (TERMINÉ)

### Statut
✅ **COMPLÉTÉ** - Les modèles sont ajoutés au schema.prisma

### Modèles créés

#### 1. EmailProvider
```prisma
model EmailProvider {
  id              String       @id @default(uuid())
  name            String
  type            ProviderType
  active          Boolean      @default(true)
  priority        Int          @default(0)

  // SMTP Configuration
  smtpHost        String?
  smtpPort        Int?
  smtpSecure      Boolean      @default(false)
  smtpUser        String?
  smtpPassword    String?
  smtpFrom        String?

  // SendGrid Configuration
  sendgridApiKey  String?

  // Webhook Configuration
  webhookUrl      String?
  webhookHeaders  Json?

  // Rate Limiting
  dailyLimit      Int?
  dailySent       Int          @default(0)
  lastResetAt     DateTime?

  // Metadata
  metadata        Json?
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt
  sendLogs        NewsletterSendLog[]

  @@index([type, active])
  @@index([priority])
}
```

#### 2. NewsletterSendLog
```prisma
model NewsletterSendLog {
  id              String                @id @default(uuid())
  jobId           String?
  subscriberId    String?
  providerId      String?
  providerType    ProviderType?
  to              String
  subject         String
  status          EmailSendStatus       @default(PENDING)

  // Error tracking
  errorMessage    String?
  errorCode       String?
  errorDetails    Json?

  // Timestamps
  sentAt          DateTime?
  deliveredAt     DateTime?
  openedAt        DateTime?
  clickedAt       DateTime?
  bouncedAt       DateTime?

  // Provider metadata
  providerMetadata Json?
  messageId       String?

  createdAt       DateTime              @default(now())

  provider        EmailProvider?        @relation(fields: [providerId], references: [id])

  @@index([jobId])
  @@index([subscriberId])
  @@index([providerId])
  @@index([status])
  @@index([sentAt])
}
```

#### 3. EmailSendStatus (enum)
```prisma
enum EmailSendStatus {
  PENDING
  SENT
  DELIVERED
  OPENED
  CLICKED
  BOUNCED
  FAILED
}
```

### Migration créée
📁 `prisma/migrations/20260128120000_add_email_provider_system/migration.sql`

### Instructions pour appliquer la migration
```bash
# Depuis la racine du projet
cd server
npx prisma migrate deploy

# Ou en développement
npx prisma migrate dev
```

---

## 🔧 TÂCHE 2 : Service de sélection de provider

### Fichier à créer
📁 `server/src/services/emailProviderService.ts`

### Fonctions à implémenter

#### 1. `getActiveProvider()`
**Description** : Retourne le provider actif avec la plus haute priorité

```typescript
/**
 * Retourne le provider actif prioritaire
 * @returns EmailProvider ou null si aucun provider actif
 */
async function getActiveProvider(): Promise<EmailProvider | null> {
  // 1. Récupérer tous les providers actifs triés par priorité DESC
  // 2. Vérifier les limites quotidiennes (dailySent < dailyLimit)
  // 3. Reset dailySent si lastResetAt < aujourd'hui
  // 4. Retourner le premier provider valide
}
```

#### 2. `getProviderForJob(jobId: string)`
**Description** : Sélectionne un provider pour un job spécifique

```typescript
/**
 * Sélectionne le provider approprié pour un job
 * @param jobId - ID du job de newsletter
 * @returns Provider sélectionné
 */
async function getProviderForJob(jobId: string): Promise<EmailProvider | null> {
  // 1. Récupérer le job pour obtenir le pays/département
  // 2. Vérifier s'il y a une configuration spécifique pour ce pays
  // 3. Sinon, utiliser getActiveProvider()
}
```

#### 3. `testProviderConnection(providerId: string)`
**Description** : Teste la connexion d'un provider

```typescript
/**
 * Teste la connexion d'un provider
 * @param providerId - ID du provider à tester
 * @returns { success: boolean, message: string, response: any }
 */
async function testProviderConnection(
  providerId: string
): Promise<{
  success: boolean;
  message: string;
  response?: any;
}> {
  // 1. Récupérer le provider
  // 2. Selon le type :
  //    - SENDGRID: Tester avec l'API SendGrid
  //    - SMTP/SMTP_RELAY: Tester la connexion SMTP
  //    - WEBHOOK: Envoyer un ping
  //    - EXPORT_ONLY: Retourner success immédiatement
  // 3. Retourner le résultat
}
```

#### 4. `logEmailSend(data: LogData)`
**Description** : Enregistre un log d'envoi

```typescript
interface LogData {
  jobId?: string;
  subscriberId?: string;
  providerId: string;
  providerType: ProviderType;
  to: string;
  subject: string;
  status: EmailSendStatus;
  errorMessage?: string;
  errorCode?: string;
  messageId?: string;
}

async function logEmailSend(data: LogData): Promise<void> {
  // Créer un enregistrement NewsletterSendLog
}
```

#### 5. `handleProviderFailure(providerId: string, error: Error)`
**Description** : Gère les échecs et active le fallback

```typescript
/**
 * Gère un échec de provider
 * @param providerId - ID du provider qui a échoué
 * @param error - Erreur survenue
 * @returns Provider suivant ou null
 */
async function handleProviderFailure(
  providerId: string,
  error: Error
): Promise<EmailProvider | null> {
  // 1. Logger l'erreur
  // 2. Incrémenter un compteur d'échecs (dans metadata)
  // 3. Si trop d'échecs consécutifs, désactiver le provider
  // 4. Retourner le provider suivant (priorité - 1)
}
```

#### 6. `getProviderStats(providerId: string, startDate?: Date, endDate?: Date)`
**Description** : Statistiques d'utilisation d'un provider

```typescript
/**
 * Retourne les statistiques d'un provider
 * @param providerId - ID du provider
 * @param startDate - Date de début (optionnel)
 * @param endDate - Date de fin (optionnel)
 * @returns Statistiques
 */
async function getProviderStats(
  providerId: string,
  startDate?: Date,
  endDate?: Date
): Promise<{
  totalSent: number;
  totalDelivered: number;
  totalOpened: number;
  totalClicked: number;
  totalBounced: number;
  totalFailed: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
}> {
  // Aggréger les NewsletterSendLog du provider
}
```

### Dépendances
```bash
npm install nodemailer @types/nodemailer
```

### Structure du fichier
```typescript
import { prisma } from '../db/prisma.js';
import { ProviderType, EmailSendStatus } from '@prisma/client';
import nodemailer from 'nodemailer';
import sgMail from '@sendgrid/mail';

export const emailProviderService = {
  getActiveProvider,
  getProviderForJob,
  testProviderConnection,
  logEmailSend,
  handleProviderFailure,
  getProviderStats,
};
```

---

## 🔄 TÂCHE 3 : Refactoriser emailService

### Fichier à modifier
📁 `server/src/services/emailService.ts`

### Objectif
Rendre emailService provider-agnostic en utilisant des adapters pour chaque type de provider.

### Architecture proposée

#### 1. Créer une interface commune
```typescript
interface EmailAdapter {
  send(params: EmailParams): Promise<{ messageId?: string; rawResponse?: any }>;
  testConnection(): Promise<{ success: boolean; message: string; response?: any }>;
}
```

#### 2. Implémenter les adapters

**A. SendGridAdapter**
```typescript
class SendGridAdapter implements EmailAdapter {
  constructor(private apiKey: string) {}

  async send(params: EmailParams) {
    sgMail.setApiKey(this.apiKey);
    const result = await sgMail.send(params);
    return {
      messageId: result[0]?.headers['x-message-id'],
      rawResponse: result,
    };
  }

  async testConnection() {
    // Tester avec l'API SendGrid
  }
}
```

**B. SmtpAdapter**
```typescript
class SmtpAdapter implements EmailAdapter {
  private transporter: nodemailer.Transporter;

  constructor(config: {
    host: string;
    port: number;
    secure: boolean;
    auth?: { user: string; pass: string };
  }) {
    this.transporter = nodemailer.createTransport(config);
  }

  async send(params: EmailParams) {
    const result = await this.transporter.sendMail({
      from: params.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    return {
      messageId: result.messageId,
      rawResponse: result,
    };
  }

  async testConnection() {
    await this.transporter.verify();
    return { success: true, message: 'SMTP connection successful' };
  }
}
```

**C. ExportOnlyAdapter**
```typescript
class ExportOnlyAdapter implements EmailAdapter {
  async send(params: EmailParams) {
    // Ne pas envoyer, juste retourner le HTML
    return {
      rawResponse: { html: params.html, exported: true },
    };
  }

  async testConnection() {
    return { success: true, message: 'Export only - no connection needed' };
  }
}
```

**D. WebhookAdapter**
```typescript
class WebhookAdapter implements EmailAdapter {
  constructor(private url: string, private headers?: Record<string, string>) {}

  async send(params: EmailParams) {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.headers,
      },
      body: JSON.stringify(params),
    });
    return {
      messageId: response.headers.get('x-message-id') || undefined,
      rawResponse: await response.json(),
    };
  }

  async testConnection() {
    // Ping le webhook
  }
}
```

#### 3. Factory d'adapter
```typescript
function createAdapter(provider: EmailProvider): EmailAdapter {
  switch (provider.type) {
    case 'SENDGRID':
      return new SendGridAdapter(provider.sendgridApiKey!);

    case 'SMTP':
    case 'SMTP_RELAY':
      return new SmtpAdapter({
        host: provider.smtpHost!,
        port: provider.smtpPort!,
        secure: provider.smtpSecure!,
        auth: provider.smtpUser
          ? { user: provider.smtpUser, pass: provider.smtpPassword! }
          : undefined,
      });

    case 'EXPORT_ONLY':
      return new ExportOnlyAdapter();

    case 'WEBHOOK':
      return new WebhookAdapter(provider.webhookUrl!, provider.webhookHeaders as any);

    default:
      throw new Error(`Unknown provider type: ${provider.type}`);
  }
}
```

#### 4. Refactor de `sendEmail()`
```typescript
export async function sendEmailWithProvider(
  params: EmailParams,
  preferredProviderId?: string
): Promise<{ success: boolean; messageId?: string; providerId: string }> {

  let provider: EmailProvider | null;
  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    attempts++;

    // 1. Sélectionner le provider
    if (attempts === 1 && preferredProviderId) {
      provider = await prisma.emailProvider.findUnique({
        where: { id: preferredProviderId },
      });
    } else {
      provider = await emailProviderService.getActiveProvider();
    }

    if (!provider) {
      throw new Error('No active email provider available');
    }

    try {
      // 2. Créer l'adapter
      const adapter = createAdapter(provider);

      // 3. Envoyer l'email
      const result = await adapter.send(params);

      // 4. Logger le succès
      await emailProviderService.logEmailSend({
        providerId: provider.id,
        providerType: provider.type,
        to: Array.isArray(params.to) ? params.to[0] : params.to,
        subject: params.subject,
        status: 'SENT',
        messageId: result.messageId,
      });

      // 5. Incrémenter dailySent
      await prisma.emailProvider.update({
        where: { id: provider.id },
        data: { dailySent: { increment: 1 } },
      });

      return {
        success: true,
        messageId: result.messageId,
        providerId: provider.id,
      };

    } catch (error) {
      // 6. Logger l'échec
      await emailProviderService.logEmailSend({
        providerId: provider.id,
        providerType: provider.type,
        to: Array.isArray(params.to) ? params.to[0] : params.to,
        subject: params.subject,
        status: 'FAILED',
        errorMessage: error.message,
        errorCode: error.code,
      });

      // 7. Gérer le fallback
      const nextProvider = await emailProviderService.handleProviderFailure(
        provider.id,
        error
      );

      if (!nextProvider && attempts >= maxAttempts) {
        throw new Error(`All email providers failed after ${attempts} attempts`);
      }

      // Continuer avec le provider suivant
    }
  }

  throw new Error('Max attempts reached');
}
```

#### 5. Garder la compatibilité
```typescript
// Ancienne fonction (gardée pour compatibilité)
export async function sendEmail(params: EmailParams) {
  const result = await sendEmailWithProvider(params);
  return result;
}
```

---

## 🛣️ TÂCHE 4 : Routes API de gestion des providers

### Fichier à créer
📁 `server/src/routes/emailProviders.ts`

### Routes à implémenter

#### 1. GET /api/email-providers
**Description** : Lister tous les providers

```typescript
emailProvidersRouter.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  const providers = await prisma.emailProvider.findMany({
    orderBy: [{ active: 'desc' }, { priority: 'desc' }],
    include: {
      _count: {
        select: { sendLogs: true },
      },
    },
  });

  return res.json(providers);
});
```

#### 2. POST /api/email-providers
**Description** : Créer un nouveau provider

```typescript
emailProvidersRouter.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  const payload = z.object({
    name: z.string().min(1),
    type: z.enum(['SENDGRID', 'SMTP', 'SMTP_RELAY', 'EXPORT_ONLY', 'WEBHOOK']),
    active: z.boolean().default(true),
    priority: z.number().default(0),
    dailyLimit: z.number().optional(),

    // SMTP
    smtpHost: z.string().optional(),
    smtpPort: z.number().optional(),
    smtpSecure: z.boolean().optional(),
    smtpUser: z.string().optional(),
    smtpPassword: z.string().optional(),
    smtpFrom: z.string().optional(),

    // SendGrid
    sendgridApiKey: z.string().optional(),

    // Webhook
    webhookUrl: z.string().optional(),
    webhookHeaders: z.record(z.string()).optional(),
  }).parse(req.body);

  const provider = await prisma.emailProvider.create({
    data: payload,
  });

  return res.status(201).json(provider);
});
```

#### 3. GET /api/email-providers/:id
**Description** : Détails d'un provider

```typescript
emailProvidersRouter.get('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  const provider = await prisma.emailProvider.findUnique({
    where: { id: req.params.id },
    include: {
      sendLogs: {
        take: 20,
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!provider) {
    return res.status(404).json({ message: 'Provider not found' });
  }

  return res.json(provider);
});
```

#### 4. PATCH /api/email-providers/:id
**Description** : Modifier un provider

```typescript
emailProvidersRouter.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  const payload = z.object({
    name: z.string().optional(),
    active: z.boolean().optional(),
    priority: z.number().optional(),
    dailyLimit: z.number().optional(),
    // ... autres champs optionnels
  }).parse(req.body);

  const provider = await prisma.emailProvider.update({
    where: { id: req.params.id },
    data: payload,
  });

  return res.json(provider);
});
```

#### 5. DELETE /api/email-providers/:id
**Description** : Supprimer un provider

```typescript
emailProvidersRouter.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  await prisma.emailProvider.delete({
    where: { id: req.params.id },
  });

  return res.status(204).send();
});
```

#### 6. POST /api/email-providers/:id/test
**Description** : Tester la connexion d'un provider

```typescript
emailProvidersRouter.post('/:id/test', requireAuth, requireAdmin, async (req, res, next) => {
  const result = await emailProviderService.testProviderConnection(req.params.id);
  return res.json(result);
});
```

#### 7. POST /api/email-providers/:id/priority
**Description** : Changer la priorité

```typescript
emailProvidersRouter.post('/:id/priority', requireAuth, requireAdmin, async (req, res, next) => {
  const { direction } = z.object({
    direction: z.enum(['up', 'down']),
  }).parse(req.body);

  const provider = await prisma.emailProvider.findUnique({
    where: { id: req.params.id },
  });

  if (!provider) {
    return res.status(404).json({ message: 'Provider not found' });
  }

  const newPriority = provider.priority + (direction === 'up' ? 1 : -1);

  const updated = await prisma.emailProvider.update({
    where: { id: req.params.id },
    data: { priority: newPriority },
  });

  return res.json(updated);
});
```

#### 8. GET /api/email-providers/:id/stats
**Description** : Statistiques d'utilisation

```typescript
emailProvidersRouter.get('/:id/stats', requireAuth, requireAdmin, async (req, res, next) => {
  const { startDate, endDate } = req.query;

  const stats = await emailProviderService.getProviderStats(
    req.params.id,
    startDate ? new Date(startDate as string) : undefined,
    endDate ? new Date(endDate as string) : undefined
  );

  return res.json(stats);
});
```

### Intégration dans app.ts
```typescript
import { emailProvidersRouter } from './routes/emailProviders.js';

app.use('/api/email-providers', emailProvidersRouter);
```

---

## 🎨 TÂCHE 5 : Composants React Frontend

### Fichiers à créer
📁 `components/EmailProviderList.tsx`
📁 `components/EmailProviderForm.tsx`
📁 `components/EmailProviderStats.tsx`
📁 `components/ProviderTypeIcon.tsx`

### 1. EmailProviderForm.tsx
Formulaire de création/édition avec champs conditionnels

```typescript
interface EmailProviderFormProps {
  provider?: EmailProvider;
  onSuccess: () => void;
  onCancel: () => void;
}

export function EmailProviderForm({ provider, onSuccess, onCancel }: EmailProviderFormProps) {
  const [type, setType] = useState(provider?.type || 'SENDGRID');

  return (
    <form onSubmit={handleSubmit}>
      {/* Champs communs */}
      <FormField name="name" label="Nom du provider" required />
      <FormField name="type" label="Type" as="select" onChange={setType} required>
        <option value="SENDGRID">SendGrid</option>
        <option value="SMTP">SMTP</option>
        <option value="SMTP_RELAY">SMTP Relay</option>
        <option value="EXPORT_ONLY">Export HTML uniquement</option>
        <option value="WEBHOOK">Webhook</option>
      </FormField>
      <FormField name="priority" label="Priorité" type="number" />
      <FormField name="dailyLimit" label="Limite quotidienne" type="number" />

      {/* Champs conditionnels */}
      {type === 'SENDGRID' && (
        <FormField name="sendgridApiKey" label="Clé API SendGrid" type="password" />
      )}

      {(type === 'SMTP' || type === 'SMTP_RELAY') && (
        <>
          <FormField name="smtpHost" label="Hôte SMTP" required />
          <FormField name="smtpPort" label="Port SMTP" type="number" required />
          <FormField name="smtpSecure" label="SSL/TLS" as="checkbox" />
          <FormField name="smtpUser" label="Utilisateur SMTP" />
          <FormField name="smtpPassword" label="Mot de passe SMTP" type="password" />
          <FormField name="smtpFrom" label="Adresse d'envoi" />
        </>
      )}

      {type === 'WEBHOOK' && (
        <>
          <FormField name="webhookUrl" label="URL du Webhook" required />
          <FormField name="webhookHeaders" label="Headers (JSON)" as="textarea" />
        </>
      )}

      <div className="flex gap-2">
        <Button type="submit">Enregistrer</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
```

### 2. EmailProviderList.tsx
Liste des providers avec badge de statut

```typescript
export function EmailProviderList() {
  const { data: providers, isLoading } = useQuery({
    queryKey: ['email-providers'],
    queryFn: () => fetch('/api/email-providers').then(r => r.json()),
  });

  if (isLoading) return <Loading />;

  return (
    <div className="space-y-4">
      {providers.map((provider) => (
        <div key={provider.id} className="border rounded p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ProviderTypeIcon type={provider.type} />
              <div>
                <h3 className="font-semibold">{provider.name}</h3>
                <p className="text-sm text-gray-500">{provider.type}</p>
              </div>
              {provider.active && (
                <Badge variant="success">Actif</Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button onClick={() => testProvider(provider.id)}>
                Tester
              </Button>
              <Button onClick={() => editProvider(provider)}>
                Modifier
              </Button>
              <Button onClick={() => deleteProvider(provider.id)} variant="danger">
                Supprimer
              </Button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500">Priorité</p>
              <p className="font-semibold">{provider.priority}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Envoyés aujourd'hui</p>
              <p className="font-semibold">{provider.dailySent} / {provider.dailyLimit || '∞'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total envois</p>
              <p className="font-semibold">{provider._count.sendLogs}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
```

### 3. ProviderTypeIcon.tsx
Icône selon le type de provider

```typescript
interface ProviderTypeIconProps {
  type: ProviderType;
  className?: string;
}

export function ProviderTypeIcon({ type, className }: ProviderTypeIconProps) {
  const icons = {
    SENDGRID: '📧',
    SMTP: '📮',
    SMTP_RELAY: '🔄',
    EXPORT_ONLY: '📄',
    WEBHOOK: '🔗',
  };

  return <span className={className}>{icons[type]}</span>;
}
```

### 4. Intégration dans Admin.tsx
Ajouter une section "Paramètres d'envoi"

```typescript
// Dans pages/Admin.tsx
{activeTab === 'email-providers' && (
  <div>
    <div className="flex justify-between items-center mb-6">
      <h2 className="text-2xl font-bold">Providers d'envoi</h2>
      <Button onClick={() => setShowCreateModal(true)}>
        Ajouter un provider
      </Button>
    </div>

    <EmailProviderList />

    {showCreateModal && (
      <Modal onClose={() => setShowCreateModal(false)}>
        <EmailProviderForm
          onSuccess={() => {
            setShowCreateModal(false);
            queryClient.invalidateQueries(['email-providers']);
          }}
          onCancel={() => setShowCreateModal(false)}
        />
      </Modal>
    )}
  </div>
)}
```

---

## ⚙️ TÂCHE 6 : Logique de fallback dans le workflow d'envoi

### Fichiers à modifier
📁 `server/src/queues/newsletterQueue.ts`
📁 `server/src/services/emailProviderService.ts`

### 1. Modifier le Worker pour utiliser le système de providers

```typescript
// server/src/queues/newsletterQueue.ts

export const createNewsletterWorker = () => {
  const connection = createConnection();
  const worker = new Worker(
    NEWSLETTER_QUEUE,
    async (job) => {
      const jobId = job.data.jobId as string;
      const newsletterJob = await prisma.newsletterJob.findUnique({
        where: { id: jobId },
        include: {
          config: true,
          items: { include: { ad: true, affiliate: true } }
        },
      });

      if (!newsletterJob) {
        throw new Error('Newsletter job not found');
      }

      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: 'SENDING' },
      });

      // Utiliser le nouveau système avec retry automatique
      await sendNewsletterToSubscribersWithFallback(newsletterJob);

      await prisma.newsletterJob.update({
        where: { id: jobId },
        data: { status: 'SENT', sentAt: new Date() },
      });
    },
    {
      connection,
      ...newsletterWorkerOptions,
    }
  );

  // ... reste du code
};
```

### 2. Créer la fonction avec fallback

```typescript
// server/src/services/emailService.ts

export async function sendNewsletterToSubscribersWithFallback(
  job: NewsletterJobWithItems
): Promise<{
  sentCount: number;
  failedCount: number;
  providerUsed: string[];
}> {
  const whereClause: { status: string; country?: string; department?: string } = {
    status: 'ACTIVE'
  };

  if (job.country) whereClause.country = job.country;
  if (job.departmentCode) whereClause.department = job.departmentCode;

  const subscribers = await prisma.subscriber.findMany({
    where: whereClause,
  });

  let sentCount = 0;
  let failedCount = 0;
  const providerUsed: string[] = [];

  for (const subscriber of subscribers) {
    try {
      // Utiliser sendEmailWithProvider qui gère déjà le fallback
      const result = await sendEmailWithProvider(
        {
          to: subscriber.email,
          subject: `Business 2.0 Newsletter - ${job.config.country}`,
          html: await buildNewsletterHtml(job, subscriber.id),
          customArgs: {
            subscriber_id: subscriber.id,
            job_id: job.id,
          },
        },
        undefined // Laisser le système choisir le provider
      );

      if (result.success) {
        sentCount++;
        if (!providerUsed.includes(result.providerId)) {
          providerUsed.push(result.providerId);
        }

        await prisma.subscriber.update({
          where: { id: subscriber.id },
          data: { emailsSent: { increment: 1 } },
        });
      }
    } catch (error) {
      failedCount++;
      logger.error(
        { email: subscriber.email, jobId: job.id, error },
        "Failed to send newsletter to subscriber after all fallback attempts"
      );
    }
  }

  logger.info(
    `Newsletter ${job.id} sent to ${sentCount}/${subscribers.length} subscribers using ${providerUsed.length} provider(s)`
  );

  return { sentCount, failedCount, providerUsed };
}
```

### 3. Gestion intelligente du fallback

```typescript
// server/src/services/emailProviderService.ts

export async function handleProviderFailure(
  providerId: string,
  error: Error
): Promise<EmailProvider | null> {
  const provider = await prisma.emailProvider.findUnique({
    where: { id: providerId },
  });

  if (!provider) return null;

  // Récupérer les métadonnées
  const metadata = (provider.metadata as any) || { failureCount: 0 };
  metadata.failureCount = (metadata.failureCount || 0) + 1;
  metadata.lastFailure = {
    at: new Date().toISOString(),
    message: error.message,
    code: error.code,
  };

  // Si plus de 5 échecs consécutifs, désactiver le provider
  if (metadata.failureCount >= 5) {
    await prisma.emailProvider.update({
      where: { id: providerId },
      data: {
        active: false,
        metadata,
      },
    });

    logger.warn(`Email provider ${providerId} deactivated after 5 consecutive failures`);

    // Envoyer une alerte admin
    await sendAlertToAdmin(
      `Provider ${provider.name} désactivé après trop d'échecs: ${error.message}`
    );
  } else {
    await prisma.emailProvider.update({
      where: { id: providerId },
      data: { metadata },
    });
  }

  // Retourner le provider suivant
  const nextProvider = await prisma.emailProvider.findFirst({
    where: {
      active: true,
      priority: { lt: provider.priority },
    },
    orderBy: { priority: 'desc' },
  });

  return nextProvider;
}
```

### 4. Reset des compteurs quotidiens

```typescript
// Dans getActiveProvider()

async function getActiveProvider(): Promise<EmailProvider | null> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const providers = await prisma.emailProvider.findMany({
    where: { active: true },
    orderBy: { priority: 'desc' },
  });

  for (const provider of providers) {
    // Reset du compteur si nécessaire
    if (
      !provider.lastResetAt ||
      new Date(provider.lastResetAt) < today
    ) {
      await prisma.emailProvider.update({
        where: { id: provider.id },
        data: {
          dailySent: 0,
          lastResetAt: new Date(),
        },
      });
    }

    // Vérifier la limite
    if (!provider.dailyLimit || provider.dailySent < provider.dailyLimit) {
      return provider;
    }
  }

  return null;
}
```

---

## 📄 TÂCHE 7 : Export HTML fonctionnel

### Objectif
S'assurer que le provider `EXPORT_ONLY` génère correctement le HTML pour usage externe.

### 1. Vérifier la route existante

```typescript
// server/src/routes/newsletters.ts
newslettersRouter.get('/jobs/:id/export', requireAuth, requireAdmin, async (req, res, next) => {
  // ... code existant
});
```

### 2. Créer une fonction d'export réutilisable

```typescript
// server/src/services/emailService.ts

export async function exportNewsletterHtml(
  job: NewsletterJobWithItems,
  options?: {
    includeFooter?: boolean;
    includeTracking?: boolean;
    subscriberId?: string;
  }
): Promise<string> {
  const {
    includeFooter = true,
    includeTracking = true,
    subscriberId
  } = options || {};

  let html = await buildNewsletterHtml(job, subscriberId);

  if (includeFooter) {
    const footer = `
      <div style="margin-top:16px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        <p style="margin:0;">
          Généré automatiquement le ${new Date().toLocaleString('fr-FR')}
        </p>
        <p style="margin:8px 0 0;">
          Business 2.0 - Newsletter Export
        </p>
      </div>
    `;
    html = appendFooter(html, footer);
  }

  if (includeTracking && subscriberId) {
    const pixelUrl = buildPublicUrl(`/analytics/open/${subscriberId}/${job.id}`);
    html = appendTrackingPixel(html, pixelUrl);
  }

  return html;
}
```

### 3. Mettre à jour ExportOnlyAdapter

```typescript
class ExportOnlyAdapter implements EmailAdapter {
  private job: NewsletterJobWithItems | null = null;
  private subscriberId: string | undefined;

  setContext(job: NewsletterJobWithItems, subscriberId?: string) {
    this.job = job;
    this.subscriberId = subscriberId;
  }

  async send(params: EmailParams) {
    if (!this.job) {
      throw new Error('Job context not set for export');
    }

    const html = await exportNewsletterHtml(this.job, {
      includeFooter: true,
      includeTracking: !!this.subscriberId,
      subscriberId: this.subscriberId,
    });

    return {
      rawResponse: {
        html,
        exported: true,
        filename: `newsletter-${this.job.country}-${this.job.departmentCode || 'all'}-${this.job.scheduledAt.toISOString().split('T')[0]}.html`,
      },
    };
  }

  async testConnection() {
    return {
      success: true,
      message: 'Export only - no connection needed'
    };
  }
}
```

### 4. Route d'export améliorée

```typescript
newslettersRouter.get('/jobs/:id/export', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const job = await prisma.newsletterJob.findUnique({
      where: { id: req.params.id },
      include: {
        items: { include: { ad: true, affiliate: true } },
        config: true,
      },
    });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Utiliser la nouvelle fonction d'export
    const html = await exportNewsletterHtml(job as NewsletterJobWithItems, {
      includeFooter: true,
      includeTracking: false, // Pas de tracking pour l'export manuel
    });

    // Sauvegarder si nécessaire
    if (!job.generatedHtml) {
      await prisma.newsletterJob.update({
        where: { id: req.params.id },
        data: {
          generatedHtml: html,
          htmlGeneratedAt: new Date(),
        },
      });
    }

    // Envoyer le fichier
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="newsletter-${job.country}-${job.departmentCode || 'all'}-${job.scheduledAt.toISOString().split('T')[0]}.html"`
    );
    return res.send(html);
  } catch (error) {
    return next(error);
  }
});
```

### 5. Bouton d'export dans le frontend

```typescript
// Dans pages/Admin.tsx ou composant dédié

function ExportNewsletterButton({ jobId }: { jobId: string }) {
  const handleExport = async () => {
    const response = await fetch(`/api/newsletters/jobs/${jobId}/export`);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = response.headers
      .get('Content-Disposition')
      ?.match(/filename="(.+)"/)?.[1] || 'newsletter.html';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Button onClick={handleExport} variant="secondary">
      📥 Exporter HTML
    </Button>
  );
}
```

---

## 📝 Checklist de déploiement

Avant de mettre en production :

### Backend
- [ ] Appliquer la migration Prisma
- [ ] Installer les dépendances (`npm install nodemailer @types/nodemailer`)
- [ ] Créer le service `emailProviderService.ts`
- [ ] Refactoriser `emailService.ts`
- [ ] Créer les routes `emailProviders.ts`
- [ ] Mettre à jour le worker avec le fallback
- [ ] Tester tous les types de providers
- [ ] Vérifier les logs d'envoi

### Frontend
- [ ] Créer `EmailProviderForm.tsx`
- [ ] Créer `EmailProviderList.tsx`
- [ ] Créer `ProviderTypeIcon.tsx`
- [ ] Créer `EmailProviderStats.tsx`
- [ ] Intégrer dans `Admin.tsx`
- [ ] Ajouter les traductions si nécessaire

### Tests
- [ ] Test SendGrid avec vraie API key
- [ ] Test SMTP avec serveur réel
- [ ] Test Webhook avec endpoint réel
- [ ] Test Export HTML
- [ ] Test fallback (simuler échec SendGrid → basculement SMTP)
- [ ] Test limites quotidiennes
- [ ] Test désactivation auto après échecs

### Documentation
- [ ] Mettre à jour le README
- [ ] Documenter les variables d'environnement
- [ ] Créer un guide de configuration
- [ ] Ajouter des exemples de providers

---

## 🔐 Sécurité

### Champs sensibles
Les mots de passe et clés API doivent être chiffrés en base :

```typescript
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY; // 32 bytes
const IV_LENGTH = 16;

function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text: string): string {
  const parts = text.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encrypted = Buffer.from(parts[1], 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let decrypted = decipher.update(encrypted);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}
```

---

## 📚 Ressources

- **Prisma Docs** : https://www.prisma.io/docs
- **Nodemailer** : https://nodemailer.com/
- **SendGrid API** : https://docs.sendgrid.com/api-reference
- **React Hook Form** : https://react-hook-form.com/
- **Zod Validation** : https://zod.dev/

---

**Document créé le** : 28 Janvier 2026
**Version** : 1.0
**Statut** : Prêt pour implémentation
