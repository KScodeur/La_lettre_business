import React from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { Copy, Crown, Eye, MapPin, Pencil, Trash2, Zap } from 'lucide-react';
import { Ad, AdStatus } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export type CampaignStatusOption = {
  value: 'All' | AdStatus;
  label: string;
};

export const translateAdStatusLabel = (status: 'All' | AdStatus, t: (key: string) => string) => {
  if (status === 'All') return t('dash.status.all');
  const key = `dash.status.${status.toLowerCase()}`;
  const translated = t(key);
  return translated === key ? status : translated;
};

export const getCampaignStatusOptions = (t: (key: string) => string): CampaignStatusOption[] => [
  { value: 'All', label: translateAdStatusLabel('All', t) },
  ...Object.values(AdStatus).map((value) => ({
    value,
    label: translateAdStatusLabel(value, t),
  })),
];

interface ExtraCampaignColumn {
  key: string;
  header: string;
  width?: string;
  render: (ad: Ad) => React.ReactNode;
}

interface CampaignsTableProps {
  ads: Ad[];
  onViewAd: (ad: Ad) => void;
  onEditAd: (ad: Ad) => void;
  onCopyAd: (ad: Ad) => void;
  onDeleteAd: (id: string) => void;
  extraColumns?: ExtraCampaignColumn[];
  renderExtraActions?: (ad: Ad) => React.ReactNode;
  renderActions?: (ad: Ad) => React.ReactNode;
}

const getStatusStyle = (status: AdStatus) => {
  switch (status) {
    case AdStatus.PUBLISHED:
      return 'bg-green-50 text-green-700 border-green-200';
    case AdStatus.SCHEDULED:
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case AdStatus.PENDING:
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

const CampaignsTable: React.FC<CampaignsTableProps> = ({
  ads,
  onViewAd,
  onEditAd,
  onCopyAd,
  onDeleteAd,
  extraColumns,
  renderExtraActions,
  renderActions,
}) => {
  const { t } = useLanguage();

  const renderAdCell = (ad: Ad) => (
    <div className="flex items-center gap-3">
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold relative ${ad.isPremium ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md' : 'bg-indigo-100 text-primary'}`}
      >
        {ad.isPremium && (
          <Crown className="w-4 h-4 absolute -top-1.5 -right-1.5 text-amber-300 fill-amber-300 drop-shadow-sm" />
        )}
        {ad.title.charAt(0)}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-bold text-slate-900 text-sm leading-snug truncate">{ad.title}</p>
          {ad.isPremium && (
            <span className="text-[10px] font-extrabold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded uppercase tracking-wide flex items-center gap-1 border border-amber-200">
              <Zap className="w-3 h-3 fill-amber-700" /> PRO
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500">{ad.sector}</p>
      </div>
    </div>
  );

  const renderTargetCell = (ad: Ad) => (
    <div className="flex flex-col gap-1">
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 w-fit">
        <MapPin className="w-3 h-3" /> {ad.department}
      </span>
      {ad.country && <span className="text-[10px] text-slate-400 ml-1">{ad.country}</span>}
    </div>
  );

  const renderTrendCell = (ad: Ad) => (
    <div className="h-10 w-24">
      {ad.dailyClicks && ad.dailyClicks.some((value) => value > 0) ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={ad.dailyClicks.map((value, index) => ({ index, value }))}>
            <Area
              type="monotone"
              dataKey="value"
              stroke={ad.isPremium ? '#F59E0B' : '#4F46E5'}
              fill={ad.isPremium ? '#FEF3C7' : '#EEF2FF'}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full flex items-center justify-center text-xs text-slate-300">--</div>
      )}
    </div>
  );

  const renderPerfCell = (ad: Ad) => (
    <div className="w-24">
      <div className="flex justify-between text-xs mb-1">
        <span className="font-medium text-slate-700">{ad.clicks} Clics</span>
      </div>
      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${ad.isPremium ? 'bg-amber-500' : 'bg-green-500'}`}
          style={{ width: `${Math.min(ad.ctr * 10, 100)}%` }}
        ></div>
      </div>
    </div>
  );

  const renderStatusCell = (ad: Ad) => (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${getStatusStyle(ad.status)}`}>
      {translateAdStatusLabel(ad.status, t)}
    </span>
  );

  const renderDefaultActions = (ad: Ad) => (
    <div className="flex justify-end gap-2">
      {renderExtraActions?.(ad)}
      <button
        onClick={() => onViewAd(ad)}
        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
        title="Voir"
      >
        <Eye className="w-4 h-4" />
      </button>
      <button
        onClick={() => onEditAd(ad)}
        className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
        title="Modifier"
      >
        <Pencil className="w-4 h-4" />
      </button>
      <button
        onClick={() => onCopyAd(ad)}
        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
        title="Copier"
      >
        <Copy className="w-4 h-4" />
      </button>
      <button
        onClick={() => onDeleteAd(ad.id)}
        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
        title="Supprimer"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  const renderActionsCell = (ad: Ad) => {
    if (renderActions) return renderActions(ad);
    return renderDefaultActions(ad);
  };

  const columnsBeforeExtras = [
    { key: 'ad', header: t('dash.table.ad'), width: '42%', render: renderAdCell },
    { key: 'target', header: t('dash.table.target'), width: '15%', render: renderTargetCell },
  ];

  const columnsAfterExtras = [
    { key: 'trend', header: `${t('dash.table.trend')} (7j)`, width: '13%', render: renderTrendCell },
    { key: 'perf', header: t('dash.table.perf'), width: '13%', render: renderPerfCell },
    { key: 'status', header: t('common.status'), width: '11%', render: renderStatusCell },
    { key: 'actions', header: t('dash.table.actions'), width: '6%', render: renderActionsCell },
  ];

  const columns = [...columnsBeforeExtras, ...(extraColumns ?? []), ...columnsAfterExtras];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-6 py-4${column.key === 'actions' ? ' text-right' : ''}`}
                style={{ width: column.width }}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {ads.length > 0 ? (
            ads.map((ad) => (
              <tr key={ad.id} className={`transition hover:bg-slate-50/80 ${ad.isPremium ? 'bg-amber-50/30' : ''}`}>
                {columns.map((column) => {
                  const cellClasses = ['px-6 py-4'];
                  if (column.key === 'ad') {
                    cellClasses.push(ad.isPremium ? 'border-l-4 border-amber-400 pl-[20px]' : 'border-l-4 border-transparent');
                  }
                  if (column.key === 'actions') {
                    cellClasses.push('text-right');
                  }

                  return (
                    <td key={`${ad.id}-${column.key}`} className={cellClasses.join(' ')} style={{ width: column.width }}>
                      {column.render(ad)}
                    </td>
                  );
                })}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} className="px-6 py-12 text-center text-slate-500">
                {t('dash.table.no_ads')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default CampaignsTable;
