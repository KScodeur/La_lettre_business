import React from 'react';

type ProviderType = 'SENDGRID' | 'SMTP' | 'SMTP_RELAY' | 'EXPORT_ONLY' | 'WEBHOOK';

interface ProviderTypeIconProps {
  type: ProviderType;
  className?: string;
}

export function ProviderTypeIcon({ type, className = '' }: ProviderTypeIconProps) {
  const icons: Record<ProviderType, { icon: string; color: string; label: string }> = {
    SENDGRID: { icon: '📧', color: 'text-blue-600', label: 'SendGrid' },
    SMTP: { icon: '📮', color: 'text-green-600', label: 'SMTP' },
    SMTP_RELAY: { icon: '🔄', color: 'text-purple-600', label: 'SMTP Relay' },
    EXPORT_ONLY: { icon: '📄', color: 'text-gray-600', label: 'Export HTML' },
    WEBHOOK: { icon: '🔗', color: 'text-orange-600', label: 'Webhook' },
  };

  const config = icons[type];

  return (
    <span
      className={`inline-flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 ${className}`}
      title={config.label}
    >
      <span className="text-xl">{config.icon}</span>
    </span>
  );
}
