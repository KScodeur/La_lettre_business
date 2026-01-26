import React, { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Eye, MousePointer, TrendingUp, Wallet } from 'lucide-react';
import { apiService } from '../services/apiService';
import { Ad } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

const data = [
  { name: 'Lun', clicks: 40 },
  { name: 'Mar', clicks: 30 },
  { name: 'Mer', clicks: 65 },
  { name: 'Jeu', clicks: 50 },
  { name: 'Ven', clicks: 90 },
  { name: 'Sam', clicks: 45 },
  { name: 'Dim', clicks: 60 },
];

const StatCard = ({ label, value, sub, icon: Icon, color }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:-translate-y-1 transition duration-300">
    <div className="flex justify-between items-start mb-4">
      <div>
        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{value}</h3>
      </div>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
    <div className="text-sm font-medium flex items-center gap-1">
      {sub}
    </div>
  </div>
);

const Stats: React.FC = () => {
  const { t } = useLanguage();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<null | { adsCount: number; publishedCount: number; pendingCount: number; totalClicks: number; avgCtr: number }>(null);
  const [totalSpent, setTotalSpent] = useState(0);

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      apiService.ads.list(),
      apiService.analytics.overview(),
      apiService.users.transactions(),
    ])
      .then(([adsResult, statsResult, transactionsResult]) => {
        if (adsResult.status === 'fulfilled') {
          setAds(adsResult.value);
        } else {
          console.error('Error fetching ads:', adsResult.reason);
          setAds([]);
        }

        if (statsResult.status === 'fulfilled') {
          setOverview(statsResult.value);
        } else {
          console.error('Error fetching stats:', statsResult.reason);
          setOverview({ adsCount: 0, publishedCount: 0, pendingCount: 0, totalClicks: 0, avgCtr: 0 });
        }

        if (transactionsResult.status === 'fulfilled') {
          const spent = transactionsResult.value
            .filter((tx) => tx.status === 'COMPLETED')
            .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
          setTotalSpent(spent);
        } else {
          console.error('Error fetching transactions:', transactionsResult.reason);
          setTotalSpent(0);
        }

        setLoading(false);
      })
      .catch((error) => {
        console.error('Unexpected error fetching stats data:', error);
        setLoading(false);
      });
  }, []);

  const topAds = useMemo(() => {
    return [...ads].sort((a, b) => b.clicks - a.clicks).slice(0, 5);
  }, [ads]);

  if (loading) return <div className="flex justify-center items-center h-96"><TrendingUp className="w-8 h-8 animate-pulse text-primary" /></div>;

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          label={t('dash.kpi.active_campaigns')}
          value={overview?.publishedCount ?? 0}
          sub={<span className="text-green-600 flex items-center"><TrendingUp className="w-4 h-4 mr-1" /> +1</span>}
          icon={TrendingUp}
          color="bg-indigo-50 text-primary"
        />
        <StatCard
          label={t('dash.kpi.open_rate')}
          value={`${Math.round((overview?.avgCtr ?? 0) * 100) / 100}%`}
          icon={Eye}
          color="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label={t('dash.kpi.clicks')}
          value={(overview?.totalClicks ?? 0).toLocaleString()}
          sub={<span className="text-green-600 flex items-center"><TrendingUp className="w-4 h-4 mr-1" /> +12%</span>}
          icon={MousePointer}
          color="bg-blue-50 text-blue-600"
        />
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl border border-slate-700 shadow-lg text-white hover:-translate-y-1 transition duration-300">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-slate-300 uppercase tracking-wide">{t('dash.kpi.budget')}</p>
              <h3 className="text-3xl font-extrabold mt-1">
                {totalSpent.toLocaleString('fr-FR')}€
              </h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center text-white">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-6">{t('dash.chart.title')}</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="colorClick" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Area type="monotone" dataKey="clicks" stroke="#4F46E5" strokeWidth={3} fillOpacity={1} fill="url(#colorClick)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-slate-900">Top annonces</h3>
            </div>

            {topAds.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                Aucune annonce pour le moment
              </div>
            ) : (
              <div className="space-y-3">
                {topAds.map((ad) => (
                  <div key={ad.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/30 transition">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{ad.title}</p>
                      <p className="text-xs text-slate-500">{ad.sector}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">{ad.clicks} clics</p>
                      <p className="text-xs text-slate-500">{Math.round(ad.ctr * 100) / 100}% CTR</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-slate-900">Etat des annonces</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Total</span>
                <span className="font-bold text-slate-900">{overview?.adsCount ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Publiees</span>
                <span className="font-bold text-slate-900">{overview?.publishedCount ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">En attente</span>
                <span className="font-bold text-slate-900">{overview?.pendingCount ?? 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Stats;
