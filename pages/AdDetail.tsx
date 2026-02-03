import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { apiService } from '../services/apiService';
import { AdPerformanceStats, AdStatus } from '../types';

const statusStyles: Record<AdStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-800 border-slate-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SCHEDULED: 'bg-blue-50 text-blue-700 border-blue-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0 }).format(value);

const formatPercent = (value: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'percent', minimumFractionDigits: 2 }).format(value);

const AdDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [details, setDetails] = useState<AdPerformanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    apiService.analytics
      .adStats(id)
      .then((payload) => setDetails(payload))
      .catch(() => setError("Impossible de charger les statistiques de l'annonce."))
      .finally(() => setLoading(false));
  }, [id]);

  const chartData = useMemo(() => {
    if (!details) return [];
    if (details.dailyClicksTimeline?.length > 0) {
      return details.dailyClicksTimeline.map((entry) => ({
        name: entry.date,
        clicks: entry.clicks,
      }));
    }
    return details.dailyClicks.map((value, index) => ({
      name: `J-${details.dailyClicks.length - 1 - index}`,
      clicks: value,
    }));
  }, [details]);

  const renderedHistory = useMemo(() => {
    if (!details) return [];
    return [...details.newsletterHistory];
  }, [details]);

  const handleBack = () => navigate('/ads');

  const handleExportCsv = async () => {
    if (!id) return;
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/analytics/export/ad/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error('Erreur lors de l\'export CSV');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ad-${id}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur export CSV:', error);
      alert('Erreur lors de l\'export CSV');
    }
  };

  const handleExportPdf = async () => {
    if (!id) return;
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/analytics/export/ad/${id}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error('Erreur lors de l\'export PDF');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ad-${id}-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur export PDF:', error);
      alert('Erreur lors de l\'export PDF');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Download className="w-16 h-16 text-primary animate-pulse" />
      </div>
    );
  }

  if (error && !details) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center">
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          Revenir aux annonces
        </button>
      </div>
    );
  }

  if (!details) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold border border-slate-200 hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour aux annonces
          </button>
          <div className="text-sm text-slate-500">
            Dernière mise à jour : {new Date(details.updatedAt).toLocaleDateString('fr-FR')}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold border border-slate-200 hover:bg-slate-100 text-slate-700"
            title="Exporter en CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold border border-slate-200 hover:bg-slate-100 text-slate-700"
            title="Exporter en PDF"
          >
            <FileText className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-xs uppercase text-slate-400 tracking-[0.2em]">Annonce</p>
            <h2 className="text-2xl font-bold text-slate-900">{details.title}</h2>
          </div>
          <span className={`inline-flex items-center px-3 py-1.5 rounded-full border text-xs font-semibold ${statusStyles[details.status]}`}>
            {details.status}
          </span>
          {details.isPremium && (
            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              ⭐ Premium
            </span>
          )}
        </div>
        {details.body && <p className="text-sm text-slate-500">{details.body}</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-slate-400">Clics totaux</p>
          <p className="text-2xl font-semibold text-slate-900">{formatNumber(details.clicks)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-slate-400">CTR moyen</p>
          <p className="text-2xl font-semibold text-slate-900">{formatPercent(details.ctr)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-slate-400">Newsletters concernées</p>
          <p className="text-2xl font-semibold text-slate-900">{details.newsletterCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-slate-400">Clics moyen / newsletter</p>
          <p className="text-2xl font-semibold text-slate-900">
            {formatNumber(Math.round(details.averageClicksPerNewsletter || 0))}
          </p>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Clics journaliers</h3>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">30 derniers jours</p>
        </div>
        <div className="h-56">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400 text-sm">
              Pas encore de clics enregistrés
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value: number) => `${value} clics`} />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  stroke="#6366f1"
                  fill="#eef2ff"
                  strokeWidth={2}
                  animationDuration={300}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Historique des newsletters</h3>
          <span className="text-xs uppercase text-slate-400 tracking-[0.3em]">{details.newsletterHistory.length} lignes</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 bg-slate-50">
              <tr>
                <th className="px-3 py-2">Date programmée</th>
                <th className="px-3 py-2">Statut</th>
                <th className="px-3 py-2">Envoyée le</th>
                <th className="px-3 py-2">Opens</th>
              <th className="px-3 py-2">Clics</th>
                <th className="px-3 py-2">Dépt.</th>
                <th className="px-3 py-2 text-right">Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {renderedHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-6 text-center text-slate-400">
                      Aucune newsletter n&apos;a encore inclus cette annonce.
                    </td>
                  </tr>
              ) : (
                renderedHistory.map((record) => (
                  <tr key={record.jobId}>
                    <td className="px-3 py-3 font-medium text-slate-900">
                      {new Date(record.scheduledAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {record.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-500">
                      {record.sentAt ? new Date(record.sentAt).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{formatNumber(record.totalOpens)}</td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{formatNumber(record.totalClicks)}</td>
                    <td className="px-3 py-3 text-slate-500">{record.departmentCode ?? '—'}</td>
                    <td className="px-3 py-3 text-right text-slate-500">{record.itemsCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AdDetail;
