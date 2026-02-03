
import React, { useEffect, useState, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, MousePointer, Eye, Wallet, MapPin, Loader2, MoreVertical, Plus, BellRing, X, Filter, Trash2, AlertTriangle, ArrowUpRight, Clock, ArrowRight, Crown, Zap, Pencil, Copy, FileText, FileSpreadsheet } from 'lucide-react';
import { apiService } from '../services/apiService';
import { notificationService } from '../services/notificationService';
import { Ad, AdStatus, User } from '../types';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import AdPreview from '../components/AdPreview';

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

interface DashboardProps {
  user?: User | null;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<null | { adsCount: number; publishedCount: number; pendingCount: number; totalClicks: number; avgCtr: number }>(null);
  const [showNotifBanner, setShowNotifBanner] = useState(false);
  const [showUpgradeSuccess, setShowUpgradeSuccess] = useState(false);
  const [totalSpent, setTotalSpent] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showTransactions, setShowTransactions] = useState(false);
  
  // Filter States
  const [filters, setFilters] = useState({
    status: 'All',
    country: 'All',
    department: 'All',
    sector: 'All'
  });

  // Delete Modal States
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [adToDelete, setAdToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewAd, setViewAd] = useState<Ad | null>(null);

  // Check for upgrade success on mount
  useEffect(() => {
    const upgraded = searchParams.get('upgraded') === 'true';
    if (upgraded) {
      setShowUpgradeSuccess(true);
      setSearchParams({}, { replace: true });
      setTimeout(() => setShowUpgradeSuccess(false), 5000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDashboardData = () => {
    setLoading(true);
    // Fetch each endpoint independently to avoid total failure if one fails
    Promise.allSettled([
      apiService.ads.list(),
      apiService.analytics.overview(),
      apiService.users.transactions()
    ])
      .then(([adsResult, statsResult, transactionsResult]) => {
        // Handle ads
        if (adsResult.status === 'fulfilled') {
          if (import.meta.env.DEV) console.log('Ads received from API:', adsResult.value);
          setAds(adsResult.value);
        } else {
          if (import.meta.env.DEV) console.error('Error fetching ads:', adsResult.reason);
          setAds([]);
        }

        // Handle stats
        if (statsResult.status === 'fulfilled') {
          if (import.meta.env.DEV) console.log('Stats received from API:', statsResult.value);
          setOverview(statsResult.value);
        } else {
          if (import.meta.env.DEV) console.error('Error fetching stats:', statsResult.reason);
          setOverview({ adsCount: 0, publishedCount: 0, pendingCount: 0, totalClicks: 0, avgCtr: 0 });
        }

        // Handle transactions
        if (transactionsResult.status === 'fulfilled') {
          setTransactions(transactionsResult.value);
          const spent = transactionsResult.value
            .filter((tx) => tx.status === 'COMPLETED')
            .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
          setTotalSpent(spent);
        } else {
          if (import.meta.env.DEV) console.error('Error fetching transactions:', transactionsResult.reason);
          setTransactions([]);
        }

        setLoading(false);
      })
      .catch((error) => {
        if (import.meta.env.DEV) console.error('Unexpected error fetching dashboard data:', error);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDashboardData();
  }, [location.key]);

  const handleExportOverviewCsv = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/analytics/export/overview`,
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
      a.download = `stats-overview-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur export CSV:', error);
      alert('Erreur lors de l\'export CSV');
    }
  };

  const handleExportOverviewPdf = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/analytics/export/overview/pdf`,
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
      a.download = `stats-overview-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur export PDF:', error);
      alert('Erreur lors de l\'export PDF');
    }
  };

  const handleExportAdsListCsv = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/analytics/export/ads`,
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
      a.download = `ads-list-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur export CSV:', error);
      alert('Erreur lors de l\'export CSV');
    }
  };

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      setShowNotifBanner(true);
    }
  }, []);

  const enableNotifications = async () => {
    const granted = await notificationService.requestPermission();
    if (granted) {
      setShowNotifBanner(false);
      notificationService.send("Notifications", "Active");
    }
  };

  const openDeleteModal = (id: string) => {
    setAdToDelete(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!adToDelete) return;
    setIsDeleting(true);
    await apiService.ads.remove(adToDelete);
    setAds(prev => prev.filter(ad => ad.id !== adToDelete));
    setIsDeleting(false);
    setDeleteModalOpen(false);
    setAdToDelete(null);
  };

  const openEdit = (ad: Ad) => {
    navigate('/create', { state: { editAd: ad } });
  };

  const openCopy = (ad: Ad) => {
    navigate('/create', { state: { editAd: ad, mode: 'copy' } });
  };

  const getStatusStyle = (status: AdStatus) => {
    switch (status) {
      case AdStatus.PUBLISHED: return 'bg-green-50 text-green-700 border-green-200';
      case AdStatus.SCHEDULED: return 'bg-blue-50 text-blue-700 border-blue-200';
      case AdStatus.PENDING: return 'bg-amber-50 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  const uniqueCountries = ['All', ...Array.from(new Set(ads.map(ad => ad.country || 'France')))];
  const uniqueDepartments = ['All', ...Array.from(new Set(ads.map(ad => ad.department)))];
  const uniqueSectors = ['All', ...Array.from(new Set(ads.map(ad => ad.sector)))];
  const uniqueStatuses = ['All', ...Object.values(AdStatus)];

  const filteredAds = ads.filter(ad => {
    const matchStatus = filters.status === 'All' || ad.status === filters.status;
    const matchCountry = filters.country === 'All' || (ad.country || 'France') === filters.country;
    const matchDept = filters.department === 'All' || ad.department === filters.department;
    const matchSector = filters.sector === 'All' || ad.sector === filters.sector;
    return matchStatus && matchCountry && matchDept && matchSector;
  });

  // Debug logs
  console.log('Total ads:', ads.length);
  console.log('Filtered ads:', filteredAds.length);
  console.log('Current filters:', filters);

  if (loading) return <div className="flex justify-center items-center h-96"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div>
      {/* UPGRADE SUCCESS BANNER */}
      {showUpgradeSuccess && (
        <div className="mb-6 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between shadow-sm animate-fade-in-down">
            <div className="flex items-center gap-4">
                <div className="p-3 bg-white rounded-full shadow-sm text-amber-500">
                    <Zap className="w-6 h-6 fill-amber-500" />
                </div>
                <div>
                    <h3 className="font-bold text-amber-900 text-lg">Premium Boost Active! ÃƒÂ°Ã…Â¸Ã…Â¡Ã¢â€šÂ¬</h3>
                </div>
            </div>
            <button onClick={() => setShowUpgradeSuccess(false)} className="text-amber-400 hover:text-amber-600">
                <X className="w-5 h-5" />
            </button>
        </div>
      )}

      {/* Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-xl font-bold text-slate-900">{t('dash.kpi.title') || 'Statistiques globales'}</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportOverviewCsv}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold border border-slate-200 hover:bg-slate-100 text-slate-700"
            title="Exporter les statistiques globales en CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Stats CSV
          </button>
          <button
            onClick={handleExportOverviewPdf}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold border border-slate-200 hover:bg-slate-100 text-slate-700"
            title="Exporter les statistiques globales en PDF"
          >
            <FileText className="w-4 h-4" />
            Stats PDF
          </button>
          <button
            onClick={handleExportAdsListCsv}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold border border-slate-200 hover:bg-slate-100 text-slate-700"
            title="Exporter la liste des annonces en CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Annonces CSV
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          label={t('dash.kpi.active_campaigns')} 
          value={overview?.publishedCount ?? 0} 
          sub={<span className="text-green-600 flex items-center"><TrendingUp className="w-4 h-4 mr-1"/> +1</span>}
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
          sub={<span className="text-green-600 flex items-center"><TrendingUp className="w-4 h-4 mr-1"/> +12%</span>}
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
        {/* Left Col: Ad Table */}
        <div className="lg:col-span-2 space-y-6">
          {/* Chart Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-6">{t('dash.chart.title')}</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="colorClick" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Area type="monotone" dataKey="clicks" stroke="#4F46E5" strokeWidth={3} fillOpacity={1} fill="url(#colorClick)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-900">{t('dash.table.title')}</h3>
                <button className="text-sm text-primary font-medium hover:underline">{t('common.view')} All</button>
            </div>
            
            {/* Filter Bar */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-wrap gap-3 items-center">
               <div className="flex items-center text-slate-400 mr-2">
                 <Filter className="w-4 h-4" />
               </div>
               
               <select 
                 className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                 value={filters.status}
                 onChange={(e) => setFilters({...filters, status: e.target.value})}
               >
                 <option value="All">All Status</option>
                 {uniqueStatuses.filter(s => s !== 'All').map(s => <option key={s} value={s}>{s}</option>)}
               </select>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                        <tr>
                            <th className="px-6 py-4">{t('dash.table.ad')}</th>
                            <th className="px-6 py-4">{t('dash.table.target')}</th>
                            <th className="px-6 py-4">{t('dash.table.trend')} (7j)</th>
                            <th className="px-6 py-4">{t('dash.table.perf')}</th>
                            <th className="px-6 py-4">{t('common.status')}</th>
                            <th className="px-6 py-4 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAds.length > 0 ? (
                        filteredAds.map((ad) => (
                          <tr key={ad.id} className={`transition hover:bg-slate-50/80 ${ad.isPremium ? 'bg-amber-50/30' : ''}`}>
                              <td className={`px-6 py-4 ${ad.isPremium ? 'border-l-4 border-amber-400 pl-[20px]' : 'border-l-4 border-transparent'}`}>
                                  <div className="flex items-center gap-3">
                                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold relative ${ad.isPremium ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md' : 'bg-indigo-100 text-primary'}`}>
                                        {ad.isPremium && <Crown className="w-4 h-4 absolute -top-1.5 -right-1.5 text-amber-300 fill-amber-300 drop-shadow-sm" />}
                                        {ad.title.charAt(0)}
                                      </div>
                                      <div>
                                          <div className="flex items-center gap-2">
                                            <p className="font-bold text-slate-900 text-sm">{ad.title}</p>
                                            {ad.isPremium && (
                                                <span className="text-[10px] font-extrabold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded uppercase tracking-wide flex items-center gap-1 border border-amber-200">
                                                    <Zap className="w-3 h-3 fill-amber-700" /> PRO
                                                </span>
                                            )}
                                          </div>
                                          <p className="text-xs text-slate-500">{ad.sector}</p>
                                      </div>
                                  </div>
                              </td>
                              <td className="px-6 py-4">
                                  <div className="flex flex-col gap-1">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 w-fit">
                                        <MapPin className="w-3 h-3" /> {ad.department}
                                    </span>
                                    {ad.country && <span className="text-[10px] text-slate-400 ml-1">{ad.country}</span>}
                                  </div>
                              </td>
                              <td className="px-6 py-4">
                                  <div className="h-10 w-24">
                                      {ad.dailyClicks && ad.dailyClicks.some(v => v > 0) ? (
                                        <ResponsiveContainer width="100%" height="100%">
                                          <AreaChart data={ad.dailyClicks.map((val, i) => ({ i, val }))}>
                                            <Area 
                                              type="monotone" 
                                              dataKey="val" 
                                              stroke={ad.isPremium ? "#F59E0B" : "#4F46E5"} 
                                              fill={ad.isPremium ? "#FEF3C7" : "#EEF2FF"} 
                                              strokeWidth={2}
                                              isAnimationActive={false}
                                            />
                                          </AreaChart>
                                        </ResponsiveContainer>
                                      ) : (
                                        <div className="h-full w-full flex items-center justify-center text-xs text-slate-300">
                                          --
                                        </div>
                                      )}
                                  </div>
                              </td>
                              <td className="px-6 py-4">
                                  <div className="w-24">
                                      <div className="flex justify-between text-xs mb-1">
                                          <span className="font-medium text-slate-700">{ad.clicks} Clics</span>
                                      </div>
                                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                          <div className={`h-full rounded-full ${ad.isPremium ? 'bg-amber-500' : 'bg-green-500'}`} style={{width: `${Math.min(ad.ctr * 10, 100)}%`}}></div>
                                      </div>
                                  </div>
                              </td>
                              <td className="px-6 py-4">
                                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${getStatusStyle(ad.status)}`}>
                                      {ad.status}
                                  </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                  <div className="flex justify-end gap-2">
                                    <button 
                                        onClick={() => setViewAd(ad)}
                                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                                        title="Voir"
                                    >
                                        <Eye className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => openEdit(ad)}
                                        className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                                        title="Modifier"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => openCopy(ad)}
                                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                                        title="Copier"
                                    >
                                        <Copy className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => openDeleteModal(ad.id)}
                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                        title="Supprimer"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                              </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                             No ads found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                </table>
            </div>
          </div>
        </div>

        {/* Right Col: Upsell & Timeline */}
        <div className="space-y-6">
           {/* Credit Wallet Card */}
           <div className="bg-gradient-to-br from-indigo-900 to-purple-800 rounded-2xl shadow-xl p-6 text-white relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
              
              <div className="flex justify-between items-start mb-6 relative z-10">
                  <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                      <Wallet className="w-6 h-6 text-white" />
                  </div>
                  <span className="bg-white/20 text-xs font-bold px-3 py-1 rounded-full backdrop-blur-sm">
                      Wallet
                  </span>
              </div>
              
              <div className="mb-8 relative z-10">
                  <p className="text-indigo-200 text-sm font-medium mb-1 uppercase tracking-wider">Balance</p>
                  <div className="flex items-baseline gap-2">
                      <h3 className="text-5xl font-extrabold tracking-tight">{user?.credits || 0}</h3>
                      <span className="text-lg font-medium text-indigo-200">{t('common.credits')}</span>
                  </div>
              </div>
              
              <button 
                onClick={() => navigate('/pricing', { state: { returnTo: `${location.pathname}${location.search}` } })}
                className="w-full py-3 bg-white text-indigo-900 rounded-xl font-bold hover:bg-indigo-50 transition shadow-lg flex items-center justify-center gap-2 group-hover:scale-[1.02] transform duration-200"
              >
                   {t('nav.buy_pack')}
                   <ArrowRight className="w-4 h-4" />
              </button>
           </div>
           
           {/* Timeline */}
           <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-indigo-500" />
                    {t('dash.timeline.title')}
                </h3>
              </div>
              
              <div className="relative space-y-0">
                 <div className="absolute left-[26px] top-3 bottom-3 w-0.5 bg-slate-100"></div>

                 {[
                   { day: '21', month: 'OCT', title: 'Newsletter Paris (75)', slot: 'Matin', availability: 'Complet' },
                   { day: '24', month: 'OCT', title: 'Digest Immo Lyon (69)', slot: 'Soir', availability: '3 places' }
                 ].map((item, i) => (
                   <div key={i} className="relative flex items-center gap-4 py-3 group cursor-pointer">
                      <div className="flex-shrink-0 w-14 h-14 bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center justify-center z-10 group-hover:border-indigo-200 group-hover:bg-indigo-50 transition">
                          <span className="text-lg font-bold text-slate-900 leading-none">{item.day}</span>
                          <span className="text-xs font-bold text-slate-500 uppercase mt-0.5">{item.month}</span>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-800 text-sm truncate group-hover:text-primary transition">{item.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{item.slot}</span>
                              <span className={`text-xs font-medium ${item.availability === 'Complet' ? 'text-red-500' : 'text-green-600'}`}>
                                  {item.availability}
                              </span>
                          </div>
                      </div>
                   </div>
                 ))}
              </div>
           </div>

           {/* Transactions History */}
           <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-indigo-500" />
                    Transactions
                </h3>
                {transactions.length > 3 && (
                  <button
                    onClick={() => setShowTransactions(!showTransactions)}
                    className="text-xs text-primary font-medium hover:underline"
                  >
                    {showTransactions ? 'Voir moins' : 'Voir tout'}
                  </button>
                )}
              </div>

              {transactions.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">
                  Aucune transaction pour le moment
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.slice(0, showTransactions ? transactions.length : 3).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/30 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
                          <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">
                            {tx.credits} Crédits
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(tx.createdAt).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900">
                          {Number(tx.amount).toLocaleString('fr-FR')}€
                        </p>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          tx.status === 'COMPLETED'
                            ? 'bg-green-100 text-green-700'
                            : tx.status === 'REFUNDED'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                          {tx.status === 'COMPLETED' ? 'Payé' : tx.status === 'REFUNDED' ? 'Remboursé' : 'En attente'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
           </div>
        </div>
      </div>

      {/* Delete Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm transition-opacity" onClick={() => !isDeleting && setDeleteModalOpen(false)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 transform transition-all scale-100" onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                        <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">{t('common.delete')} ?</h3>
                    </div>
                </div>
                
                <div className="flex gap-3 justify-end">
                    <button 
                        onClick={() => setDeleteModalOpen(false)}
                        disabled={isDeleting}
                        className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition disabled:opacity-50"
                    >
                        {t('common.cancel')}
                    </button>
                    <button 
                        onClick={confirmDelete}
                        disabled={isDeleting}
                        className="px-4 py-2 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition flex items-center gap-2 disabled:opacity-50"
                    >
                        {isDeleting ? <Loader2 className="w-4 h-4 animate-spin"/> : null}
                        {t('common.delete')}
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* View Modal */}
      {viewAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm transition-opacity" onClick={() => setViewAd(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 transform transition-all scale-100" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Annonce</h3>
                <p className="text-sm text-slate-500">{viewAd.title}</p>
              </div>
              <button onClick={() => setViewAd(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex justify-center">
              <AdPreview
                campaignName={viewAd.title}
                body={viewAd.body}
                imageUrl={viewAd.imageUrl || viewAd.image}
                cta={viewAd.ctaText || 'En savoir plus'}
                targetUrl={viewAd.targetUrl}
                country={viewAd.country || 'France'}
                deviceMode="mobile"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
