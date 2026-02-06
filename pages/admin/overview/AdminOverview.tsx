import React, { useEffect, useState } from 'react';
import { apiService } from '../../../services/apiService';
import { KPICard } from '../../components/KPICard';
import { DollarSign, Users, FileText, AlertCircle, CreditCard } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useLanguage } from '../../../contexts/LanguageContext';

export const AdminOverview = () => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [topClients, setTopClients] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<Array<{ name: string; value: number }>>([]);
  const [adsDistributionData, setAdsDistributionData] = useState<Array<{ name: string; value: number; color: string }>>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersData, analyticsData] = await Promise.all([
          apiService.admin.listUsers(),
          apiService.admin.analytics(),
        ]);

        setUsers(usersData);
        setRevenueData(analyticsData.revenue);
        setAdsDistributionData(analyticsData.adsDistribution);

        // Fetch additional data
        try {
          const [adsData, transactionsData, clientsData] = await Promise.all([
            apiService.admin.listAds(),
            apiService.admin.listTransactions(),
            apiService.admin.topClients(),
          ]);
          setAds(adsData);
          setTransactions(transactionsData);
          setTopClients(clientsData);
        } catch (err) {
        }
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleRefundTransaction = async (txId: string) => {
    try {
      await apiService.admin.refundTransaction(txId);
      // Refresh transactions
      const updated = await apiService.admin.listTransactions();
      setTransactions(updated);
    } catch (error) {
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  const pendingAds = ads.filter((a) => a.status === 'PENDING');
  const publishedAds = ads.filter((a) => a.status === 'PUBLISHED');

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-slate-900 flex items-center justify-center shadow-lg text-white">
          <DollarSign className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t('admin.overview.title')}</h2>
          <p className="text-sm text-slate-500">{t('admin.overview.subtitle')}</p>
        </div>
      </div>
      {/* TOP KPI CARDS */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          icon={DollarSign}
          label={t('admin.overview.monthlyRevenue')}
          value={`${revenueData.reduce((sum, item) => sum + item.value, 0)} €`}
          trend="+15%"
          colorClass="text-emerald-600"
          bgClass="bg-emerald-50"
        />
        <KPICard
          icon={Users}
          label={t('admin.overview.totalUsers')}
          value={users.length}
          trend="+8%"
          colorClass="text-blue-600"
          bgClass="bg-blue-50"
        />
        <KPICard
          icon={FileText}
          label={t('admin.overview.activeAds')}
          value={publishedAds.length}
          trend="+24%"
          colorClass="text-indigo-600"
          bgClass="bg-indigo-50"
        />
        <KPICard
          icon={AlertCircle}
          label={t('admin.overview.pendingReview')}
          value={pendingAds.length}
          colorClass="text-amber-600"
          bgClass="bg-amber-50"
        />
      </div>

      {/* CHARTS ROW */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">{t('admin.overview.revenueEvolution')}</h3>
              <p className="text-sm text-slate-500">{t('admin.overview.revenueSubtitle')}</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} tickFormatter={(val) => `${val}€`} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value) => [`${value} €`, 'Revenue']}
                />
                <Area type="monotone" dataKey="value" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ad Distribution */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 text-lg mb-2">{t('admin.overview.campaignType')}</h3>
            <p className="text-sm text-slate-500 mb-6">{t('admin.overview.campaignSubtitle')}</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={adsDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {adsDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none' }} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* LISTS ROW */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Recent Transactions */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-slate-400" />
              {t('admin.overview.recentTransactions')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {transactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.status === 'COMPLETED' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{tx.userEmail}</p>
                    <p className="text-xs text-slate-500">{tx.packName} • {tx.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900 text-sm">+{tx.amount} €</p>
                  <span className={`text-[10px] font-bold uppercase ${tx.status === 'COMPLETED' ? 'text-green-600' : 'text-red-500'}`}>
                    {tx.status}
                  </span>
                  {tx.status === 'COMPLETED' && (
                    <button
                      onClick={() => handleRefundTransaction(tx.id)}
                      className="block text-[10px] font-bold text-amber-600 hover:text-amber-700 mt-1"
                    >
                      {t('admin.overview.refund')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Clients */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Top Clients
            </h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {topClients.map((client, index) => (
              <div key={client.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{client.companyName || client.name}</p>
                    <p className="text-xs text-slate-500">{client.email}</p>
                  </div>
                </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900 text-sm">
                      {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(client.totalSpent || 0)}
                    </p>
                    <p className="text-xs text-slate-500">{t('admin.overview.lifetimeValue')}</p>
                  </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
