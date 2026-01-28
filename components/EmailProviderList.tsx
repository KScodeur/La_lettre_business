import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProviderTypeIcon } from './ProviderTypeIcon';
import { EmailProviderStats } from './EmailProviderStats';
import { api } from '../services/api';
import { toast } from '../utils/toast';

type ProviderType = 'SENDGRID' | 'SMTP' | 'SMTP_RELAY' | 'EXPORT_ONLY' | 'WEBHOOK';

interface EmailProvider {
  id: string;
  name: string;
  type: ProviderType;
  active: boolean;
  priority: number;
  dailyLimit: number | null;
  dailySent: number;
  lastResetAt: string | null;
  createdAt: string;
  _count: {
    sendLogs: number;
  };
}

interface EmailProviderListProps {
  onEdit: (provider: EmailProvider) => void;
}

export function EmailProviderList({ onEdit }: EmailProviderListProps) {
  const queryClient = useQueryClient();
  const [expandedProvider, setExpandedProvider] = useState<string | null>(null);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);

  const { data: providers, isLoading } = useQuery({
    queryKey: ['email-providers'],
    queryFn: async () => {
      const response = await api.get('/email-providers');
      return response.data as EmailProvider[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (providerId: string) => {
      await api.delete(`/email-providers/${providerId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-providers'] });
      toast.success('Provider supprimé avec succès');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression');
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ providerId, active }: { providerId: string; active: boolean }) => {
      await api.patch(`/email-providers/${providerId}`, { active: !active });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-providers'] });
      toast.success('Statut du provider mis à jour');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la mise à jour');
    },
  });

  const changePriorityMutation = useMutation({
    mutationFn: async ({ providerId, direction }: { providerId: string; direction: 'up' | 'down' }) => {
      await api.post(`/email-providers/${providerId}/priority`, { direction });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-providers'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erreur lors du changement de priorité');
    },
  });

  const handleTestConnection = async (providerId: string) => {
    setTestingProvider(providerId);
    try {
      const response = await api.post(`/email-providers/${providerId}/test`);
      const result = response.data;

      if (result.success) {
        toast.success(`Connexion réussie: ${result.message}`);
      } else {
        toast.error(`Échec de la connexion: ${result.message}`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erreur lors du test');
    } finally {
      setTestingProvider(null);
    }
  };

  const handleDelete = (provider: EmailProvider) => {
    if (
      !confirm(
        `Êtes-vous sûr de vouloir supprimer le provider "${provider.name}" ?\n\nCette action est irréversible.`
      )
    ) {
      return;
    }

    deleteMutation.mutate(provider.id);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white border border-gray-200 rounded-lg p-6 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-48"></div>
                  <div className="h-3 bg-gray-200 rounded w-32"></div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!providers || providers.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 text-5xl mb-4">📧</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun provider configuré</h3>
        <p className="text-gray-500">
          Ajoutez votre premier provider d'envoi d'emails pour commencer
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {providers.map((provider) => {
        const isExpanded = expandedProvider === provider.id;
        const dailyUsage = provider.dailyLimit
          ? ((provider.dailySent / provider.dailyLimit) * 100).toFixed(0)
          : null;

        return (
          <div
            key={provider.id}
            className={`bg-white border rounded-lg overflow-hidden transition-all ${
              isExpanded ? 'border-blue-300 shadow-md' : 'border-gray-200'
            }`}
          >
            {/* Header */}
            <div className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <ProviderTypeIcon type={provider.type} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-900">{provider.name}</h3>
                      {provider.active && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Actif
                        </span>
                      )}
                      {!provider.active && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Inactif
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      Priorité: {provider.priority} • {provider.type}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setExpandedProvider(isExpanded ? null : provider.id)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                    title="Voir les détails"
                  >
                    {isExpanded ? '▲' : '▼'}
                  </button>
                  <button
                    onClick={() => handleTestConnection(provider.id)}
                    disabled={testingProvider === provider.id}
                    className="px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded disabled:opacity-50"
                    title="Tester la connexion"
                  >
                    {testingProvider === provider.id ? '⏳' : '🔍'} Tester
                  </button>
                  <button
                    onClick={() => onEdit(provider)}
                    className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded"
                  >
                    ✏️ Modifier
                  </button>
                  {providers.length > 1 && (
                    <button
                      onClick={() => handleDelete(provider)}
                      className="px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded"
                      disabled={deleteMutation.isPending}
                    >
                      🗑️ Supprimer
                    </button>
                  )}
                </div>
              </div>

              {/* Statistiques rapides */}
              <div className="grid grid-cols-3 gap-4 mt-4">
                <div>
                  <p className="text-xs text-gray-500">Priorité</p>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      onClick={() =>
                        changePriorityMutation.mutate({ providerId: provider.id, direction: 'down' })
                      }
                      disabled={changePriorityMutation.isPending}
                      className="p-1 hover:bg-gray-100 rounded"
                    >
                      ▼
                    </button>
                    <span className="text-lg font-semibold">{provider.priority}</span>
                    <button
                      onClick={() =>
                        changePriorityMutation.mutate({ providerId: provider.id, direction: 'up' })
                      }
                      disabled={changePriorityMutation.isPending}
                      className="p-1 hover:bg-gray-100 rounded"
                    >
                      ▲
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Envoyés aujourd'hui</p>
                  <p className="text-lg font-semibold mt-1">
                    {provider.dailySent}
                    {provider.dailyLimit && ` / ${provider.dailyLimit}`}
                  </p>
                  {dailyUsage !== null && (
                    <div className="mt-1 w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          parseInt(dailyUsage) > 90
                            ? 'bg-red-500'
                            : parseInt(dailyUsage) > 70
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                        }`}
                        style={{ width: `${dailyUsage}%` }}
                      ></div>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-xs text-gray-500">Total envois</p>
                  <p className="text-lg font-semibold mt-1">{provider._count.sendLogs}</p>
                </div>
              </div>

              {/* Toggle actif/inactif */}
              <div className="mt-4 pt-4 border-t">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={provider.active}
                    onChange={() =>
                      toggleActiveMutation.mutate({
                        providerId: provider.id,
                        active: provider.active,
                      })
                    }
                    disabled={toggleActiveMutation.isPending}
                    className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    {provider.active ? 'Provider actif' : 'Provider inactif'}
                  </span>
                </label>
              </div>
            </div>

            {/* Section détails étendue */}
            {isExpanded && (
              <div className="border-t border-gray-200 bg-gray-50 p-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Statistiques détaillées</h4>
                <EmailProviderStatsLoader providerId={provider.id} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Composant interne pour charger les stats d'un provider
function EmailProviderStatsLoader({ providerId }: { providerId: string }) {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['email-provider-stats', providerId],
    queryFn: async () => {
      const response = await api.get(`/email-providers/${providerId}/stats`);
      return response.data;
    },
    enabled: !!providerId,
  });

  if (isLoading) {
    return <EmailProviderStats loading />;
  }

  if (!stats) {
    return <p className="text-sm text-gray-500">Aucune statistique disponible</p>;
  }

  return <EmailProviderStats stats={stats} />;
}
