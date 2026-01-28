import React from 'react';

interface EmailProviderStatsProps {
  stats: {
    totalSent: number;
    totalDelivered: number;
    totalOpened: number;
    totalClicked: number;
    totalBounced: number;
    totalFailed: number;
    deliveryRate: number;
    openRate: number;
    clickRate: number;
  };
  loading?: boolean;
}

export function EmailProviderStats({ stats, loading = false }: EmailProviderStatsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white border border-gray-200 rounded-lg p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
        ))}
      </div>
    );
  }

  const statCards = [
    {
      label: 'Envoyés',
      value: stats.totalSent,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      label: 'Délivrés',
      value: stats.totalDelivered,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      label: 'Ouverts',
      value: stats.totalOpened,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      label: 'Clics',
      value: stats.totalClicked,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    {
      label: 'Rejetés',
      value: stats.totalBounced,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    {
      label: 'Échoués',
      value: stats.totalFailed,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
    },
  ];

  const rateCards = [
    { label: 'Taux de délivrabilité', value: stats.deliveryRate, color: 'text-green-600' },
    { label: 'Taux d\'ouverture', value: stats.openRate, color: 'text-purple-600' },
    { label: 'Taux de clic', value: stats.clickRate, color: 'text-orange-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Statistiques absolues */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Volume d'envois</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {statCards.map((stat) => (
            <div key={stat.label} className={`border rounded-lg p-4 ${stat.bgColor}`}>
              <p className="text-sm font-medium text-gray-600">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color} mt-1`}>
                {stat.value.toLocaleString('fr-FR')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Taux */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Taux de performance</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {rateCards.map((rate) => (
            <div key={rate.label} className="bg-white border border-gray-200 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-600">{rate.label}</p>
              <p className={`text-3xl font-bold ${rate.color} mt-1`}>
                {rate.value.toFixed(1)}%
              </p>
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${rate.color.replace('text', 'bg')}`}
                  style={{ width: `${Math.min(rate.value, 100)}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
