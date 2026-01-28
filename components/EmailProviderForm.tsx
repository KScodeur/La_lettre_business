import React, { useState, useEffect } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProviderTypeIcon } from './ProviderTypeIcon';
import { api } from '../services/api';

type ProviderType = 'SENDGRID' | 'SMTP' | 'SMTP_RELAY' | 'EXPORT_ONLY' | 'WEBHOOK';

const providerSchema = z.object({
  name: z.string().min(1, 'Le nom est requis'),
  type: z.enum(['SENDGRID', 'SMTP', 'SMTP_RELAY', 'EXPORT_ONLY', 'WEBHOOK']),
  active: z.boolean().default(true),
  priority: z.number().min(0).default(0),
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
  webhookHeaders: z.string().optional(),
});

type ProviderFormData = z.infer<typeof providerSchema>;

interface EmailProvider {
  id: string;
  name: string;
  type: ProviderType;
  active: boolean;
  priority: number;
  dailyLimit: number | null;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecure: boolean;
  smtpUser: string | null;
  smtpPassword: string | null;
  smtpFrom: string | null;
  sendgridApiKey: string | null;
  webhookUrl: string | null;
  webhookHeaders: Record<string, string> | null;
}

interface EmailProviderFormProps {
  provider?: EmailProvider;
  onSuccess: () => void;
  onCancel: () => void;
}

export function EmailProviderForm({ provider, onSuccess, onCancel }: EmailProviderFormProps) {
  const [type, setType] = useState<ProviderType>(provider?.type || 'SENDGRID');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ProviderFormData>({
    resolver: zodResolver(providerSchema),
    defaultValues: provider
      ? {
          ...provider,
          webhookHeaders: provider.webhookHeaders ? JSON.stringify(provider.webhookHeaders, null, 2) : '',
        }
      : {
          name: '',
          type: 'SENDGRID',
          active: true,
          priority: 0,
        },
  });

  const watchedType = watch('type');

  useEffect(() => {
    setType(watchedType);
  }, [watchedType]);

  const onSubmit = async (data: ProviderFormData) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const payload = { ...data };

      // Parse webhookHeaders si fourni
      if (payload.webhookHeaders) {
        try {
          (payload as any).webhookHeaders = JSON.parse(payload.webhookHeaders);
        } catch {
          setError('Le format JSON des headers webhook est invalide');
          setIsSubmitting(false);
          return;
        }
      }

      if (provider) {
        await api.patch(`/email-providers/${provider.id}`, payload);
      } else {
        await api.post('/email-providers', payload);
      }

      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la sauvegarde du provider');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSmtp = type === 'SMTP' || type === 'SMTP_RELAY';
  const isSendGrid = type === 'SENDGRID';
  const isWebhook = type === 'WEBHOOK';
  const isExportOnly = type === 'EXPORT_ONLY';

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Champs communs */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nom du provider <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            {...register('name')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Ex: SendGrid Principal"
          />
          {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Type <span className="text-red-500">*</span>
          </label>
          <select
            {...register('type')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="SENDGRID">SendGrid</option>
            <option value="SMTP">SMTP</option>
            <option value="SMTP_RELAY">SMTP Relay</option>
            <option value="EXPORT_ONLY">Export HTML uniquement</option>
            <option value="WEBHOOK">Webhook</option>
          </select>
          {errors.type && <p className="text-red-500 text-sm mt-1">{errors.type.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Priorité
          </label>
          <input
            type="number"
            {...register('priority', { valueAsNumber: true })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="0"
          />
          <p className="text-xs text-gray-500 mt-1">Plus élevé = prioritaire</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Limite quotidienne
          </label>
          <input
            type="number"
            {...register('dailyLimit', { valueAsNumber: true })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Illimité"
          />
          <p className="text-xs text-gray-500 mt-1">Laisser vide pour illimité</p>
        </div>

        <div className="flex items-center">
          <label className="flex items-center cursor-pointer">
            <input
              type="checkbox"
              {...register('active')}
              className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Actif</span>
          </label>
        </div>
      </div>

      {/* Configuration SendGrid */}
      {isSendGrid && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <h3 className="text-sm font-semibold text-blue-800 mb-3">Configuration SendGrid</h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Clé API <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              {...register('sendgridApiKey')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="SG.xxxxxxxx"
            />
            {errors.sendgridApiKey && (
              <p className="text-red-500 text-sm mt-1">{errors.sendgridApiKey.message}</p>
            )}
          </div>
        </div>
      )}

      {/* Configuration SMTP */}
      {isSmtp && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <h3 className="text-sm font-semibold text-green-800 mb-3">
            Configuration {type === 'SMTP_RELAY' ? 'SMTP Relay' : 'SMTP'}
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hôte SMTP <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                {...register('smtpHost')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="smtp.example.com"
              />
              {errors.smtpHost && (
                <p className="text-red-500 text-sm mt-1">{errors.smtpHost.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Port <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                {...register('smtpPort', { valueAsNumber: true })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="587"
              />
              {errors.smtpPort && (
                <p className="text-red-500 text-sm mt-1">{errors.smtpPort.message}</p>
              )}
            </div>
          </div>

          <div className="mt-4">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                {...register('smtpSecure')}
                className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-700">
                Utiliser SSL/TLS
              </span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Utilisateur (optionnel)
              </label>
              <input
                type="text"
                {...register('smtpUser')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="user@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mot de passe (optionnel)
              </label>
              <input
                type="password"
                {...register('smtpPassword')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Adresse d'envoi (optionnel)
            </label>
            <input
              type="text"
              {...register('smtpFrom')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="noreply@example.com"
            />
          </div>
        </div>
      )}

      {/* Configuration Webhook */}
      {isWebhook && (
        <div className="bg-orange-50 border border-orange-200 rounded-md p-4">
          <h3 className="text-sm font-semibold text-orange-800 mb-3">Configuration Webhook</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              URL du Webhook <span className="text-red-500">*</span>
            </label>
            <input
              type="url"
              {...register('webhookUrl')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://example.com/webhook/email"
            />
            {errors.webhookUrl && (
              <p className="text-red-500 text-sm mt-1">{errors.webhookUrl.message}</p>
            )}
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Headers (JSON, optionnel)
            </label>
            <textarea
              {...register('webhookHeaders')}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              placeholder='{\n  "Authorization": "Bearer xxx",\n  "X-Custom-Header": "value"\n}'
            />
            <p className="text-xs text-gray-500 mt-1">Format JSON valide</p>
          </div>
        </div>
      )}

      {/* Info Export Only */}
      {isExportOnly && (
        <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-2">Export HTML uniquement</h3>
          <p className="text-sm text-gray-600">
            Ce mode ne génère que le HTML des newsletters sans les envoyer. Utile pour :
          </p>
          <ul className="text-sm text-gray-600 list-disc list-inside mt-2 space-y-1">
            <li>Générer des newsletters pour usage externe</li>
            <li>Tester le rendu HTML</li>
            <li>Exporter pour d'autres systèmes d'envoi</li>
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition"
          disabled={isSubmitting}
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Enregistrement...' : provider ? 'Mettre à jour' : 'Créer'}
        </button>
      </div>
    </form>
  );
}
