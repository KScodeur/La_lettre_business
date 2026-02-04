
import React, { useEffect, useState, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, MousePointer, Eye, Wallet, Loader2, Plus, BellRing, X, Filter, AlertTriangle, ArrowRight, Clock, FileText, FileSpreadsheet, Download, ChevronDown, Zap } from 'lucide-react';
import { apiService, API_BASE } from '../services/apiService';
import { notificationService } from '../services/notificationService';
import { Ad, User } from '../types';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import AdPreview from '../components/AdPreview';
import CampaignsTable, { getCampaignStatusOptions } from '../components/CampaignsTable';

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
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  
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
          setAds(adsResult.value);
        } else {
          setAds([]);
        }

        // Handle stats
        if (statsResult.status === 'fulfilled') {
          setOverview(statsResult.value);
        } else {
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
          setTransactions([]);
        }

        setLoading(false);
      })
      .catch((error) => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDashboardData();

    // Vérifier les crédits bas et notifier si nécessaire
    if (user && user.credits > 0 && user.credits <= 3) {
      // Ne notifier que si pas déjà notifié récemment (stocké dans sessionStorage)
      const lastNotification = sessionStorage.getItem('credits_low_notified');
      const lastNotified = lastNotification ? new Date(lastNotification).getTime() : 0;
      const hoursSinceLastNotification = (Date.now() - lastNotified) / (1000 * 60 * 60);

      if (hoursSinceLastNotification > 24) { // Pas plus d'une notification par 24h
        notificationService.creditsLow(user.credits);
        sessionStorage.setItem('credits_low_notified', new Date().toISOString());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportOverviewCsv = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/analytics/export/overview`,
        {
          credentials: 'include',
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
      alert('Erreur lors de l\'export CSV');
    }
  };

  const handleExportOverviewPdf = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/analytics/export/overview/pdf`,
        {
          credentials: 'include',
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
      alert('Erreur lors de l\'export PDF');
    }
  };

  const handleExportAdsListCsv = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/analytics/export/ads`,
        {
          credentials: 'include',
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

  const uniqueCountries = ['All', ...Array.from(new Set(ads.map(ad => ad.country || 'France')))];
  const uniqueDepartments = ['All', ...Array.from(new Set(ads.map(ad => ad.department)))];
  const uniqueSectors = ['All', ...Array.from(new Set(ads.map(ad => ad.sector)))];
  const statusOptions = getCampaignStatusOptions(t);

  const filteredAds = ads.filter(ad => {
    const matchStatus = filters.status === 'All' || ad.status === filters.status;
    const matchCountry = filters.country === 'All' || (ad.country || 'France') === filters.country;
    const matchDept = filters.department === 'All' || ad.department === filters.department;
    const matchSector = filters.sector === 'All' || ad.sector === filters.sector;
    return matchStatus && matchCountry && matchDept && matchSector;
  });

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

      {/* NOTIFICATION PERMISSION BANNER */}
      {showNotifBanner && (
        <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between shadow-sm animate-fade-in-down">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-full shadow-sm text-blue-500">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-blue-900 text-lg">Activer les notifications</h3>
              <p className="text-sm text-blue-700">Recevez des alertes en temps réel pour vos annonces et newsletters</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={enableNotifications}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
            >
              Activer
            </button>
            <button
              onClick={() => setShowNotifBanner(false)}
              className="text-blue-400 hover:text-blue-600 p-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-xl font-bold text-slate-900">{'Statistiques globales'}</h2>
        <div className="relative">
          <button
            onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Exporter</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${exportDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown Menu */}
          {exportDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
              <button
                onClick={() => {
                  handleExportOverviewCsv();
                  setExportDropdownOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition"
              >
                <FileSpreadsheet className="w-4 h-4 text-green-600" />
                <div>
                  <p className="font-semibold">Statistiques CSV</p>
                  <p className="text-xs text-slate-500">Exporter vos statistiques globales</p>
                </div>
              </button>
              <button
                onClick={() => {
                  handleExportOverviewPdf();
                  setExportDropdownOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition"
              >
                <FileText className="w-4 h-4 text-red-600" />
                <div>
                  <p className="font-semibold">Statistiques PDF</p>
                  <p className="text-xs text-slate-500">Rapport PDF de vos statistiques</p>
                </div>
              </button>
              <button
                onClick={() => {
                  handleExportAdsListCsv();
                  setExportDropdownOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition"
              >
                <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                <div>
                  <p className="font-semibold">Annonces CSV</p>
                  <p className="text-xs text-slate-500">Liste complète de vos annonces</p>
                </div>
              </button>
            </div>
          )}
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
                <button className="text-sm text-primary font-medium hover:underline">{t('dash.table.view_all')}</button>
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
                 {statusOptions.map((option) => (
                   <option key={option.value} value={option.value}>
                     {option.label}
                   </option>
                 ))}
               </select>
            </div>

            <CampaignsTable
              ads={filteredAds}
              onViewAd={setViewAd}
              onEditAd={openEdit}
              onCopyAd={openCopy}
              onDeleteAd={openDeleteModal}
            />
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
                  {transactions.slice(0, showTransactions ? transactions.length : 3).map((tx) => {
                    // Formatage sécurisé de la date
                    const formatDate = (dateStr: string | undefined) => {
                      if (!dateStr) return 'Date inconnue';
                      const date = new Date(dateStr);
                      if (isNaN(date.getTime())) return 'Date invalide';
                      return date.toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      });
                    };

                    return (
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
                            {formatDate(tx.createdAt || tx.created_at || tx.date)}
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
                    );
                  })}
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
