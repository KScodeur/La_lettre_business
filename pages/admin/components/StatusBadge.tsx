import React from 'react';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const statusLabels: Record<string, string> = {
    'ACTIVE': 'Actif',
    'BANNED': 'Banni',
    'PENDING': 'En attente',
    'PUBLISHED': 'Publié',
    'REJECTED': 'Rejeté',
    'COMPLETED': 'Terminé',
    'REFUNDED': 'Remboursé',
    'QUEUED': 'En file',
    'SENDING': 'Envoi en cours',
    'SENT': 'Envoyé',
    'FAILED': 'Échoué',
    'GENERATING': 'Génération en cours',
  };

  const styles: Record<string, string> = {
    'ACTIVE': 'bg-green-100 text-green-700',
    'BANNED': 'bg-red-100 text-red-700',
    'PENDING': 'bg-amber-100 text-amber-700',
    'PUBLISHED': 'bg-indigo-100 text-indigo-700',
    'REJECTED': 'bg-red-50 text-red-600',
    'COMPLETED': 'bg-emerald-50 text-emerald-600',
    'REFUNDED': 'bg-slate-100 text-slate-500',
    'QUEUED': 'bg-blue-50 text-blue-600',
    'SENDING': 'bg-purple-50 text-purple-600',
    'SENT': 'bg-green-50 text-green-600',
    'FAILED': 'bg-red-100 text-red-700',
    'GENERATING': 'bg-yellow-50 text-yellow-600',
  };

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
      {statusLabels[status] || status}
    </span>
  );
};
