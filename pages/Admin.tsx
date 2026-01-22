
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { 
  Shield, 
  Users, 
  AlertCircle, 
  CheckCircle, 
  TrendingUp, 
  Search, 
  Filter, 
  MoreVertical, 
  Ban, 
  Gift, 
  X, 
  DollarSign,
  FileText,
  MapPin,
  Loader2,
  Check,
  Eye,
  BarChart3,
  Map,
  Trophy,
  ArrowDown,
  ArrowUp,
  Calendar,
  Tag,
  Package,
  Plus,
  Trash2,
  Edit,
  Mail,
  Clock,
  Globe,
  Shuffle,
  Zap,
  Briefcase,
  Activity,
  CreditCard,
  PieChart as PieIcon,
  LayoutGrid
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie, Legend, ComposedChart, Line } from 'recharts';
import { apiService } from '../services/apiService';
import { Ad, AdStatus, InventoryStat, Transaction, User, UserRole, Pack, PromoCode, PromoType, NewsletterConfig, AffiliateOffer, NewsletterPreviewItem } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

// --- MOCK DATA FOR CHARTS ---
const REVENUE_DATA = [
  { name: 'Jan', value: 4000 },
  { name: 'Feb', value: 5200 },
  { name: 'Mar', value: 4800 },
  { name: 'Apr', value: 6100 },
  { name: 'May', value: 7500 },
  { name: 'Jun', value: 8900 },
  { name: 'Jul', value: 12450 },
];

const ADS_DISTRIBUTION_DATA = [
  { name: 'Spot Local', value: 65, color: '#4F46E5' },
  { name: 'Network', value: 35, color: '#F59E0B' },
];

const SECTOR_DISTRIBUTION = [
  { name: 'Immobilier', value: 45, color: '#4F46E5' }, // Indigo
  { name: 'Services B2B', value: 25, color: '#10B981' }, // Emerald
  { name: 'Tech / SaaS', value: 20, color: '#F59E0B' }, // Amber
  { name: 'Finance', value: 10, color: '#6366F1' }, // Indigo-400
];

// --- SUB COMPONENTS ---

const KpiCard = ({ icon: Icon, label, value, trend, colorClass, bgClass }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between hover:shadow-md transition duration-200">
    <div>
      <p className="text-sm font-bold text-slate-500 mb-1 uppercase tracking-wide">{label}</p>
      <h3 className="text-3xl font-extrabold text-slate-900">{value}</h3>
      {trend && (
        <div className={`flex items-center gap-1 text-xs font-bold mt-2 ${trend.startsWith('+') ? 'text-green-600' : 'text-red-500'}`}>
            {trend.startsWith('+') ? <TrendingUp className="w-3 h-3"/> : <TrendingUp className="w-3 h-3 rotate-180"/>}
            {trend} vs N-1
        </div>
      )}
    </div>
    <div className={`p-3 rounded-xl ${bgClass}`}>
      <Icon className={`w-6 h-6 ${colorClass}`} />
    </div>
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        'ACTIVE': 'bg-green-100 text-green-700',
        'BANNED': 'bg-red-100 text-red-700',
        'PENDING': 'bg-amber-100 text-amber-700',
        'PUBLISHED': 'bg-indigo-100 text-indigo-700',
        'REJECTED': 'bg-red-50 text-red-600',
        'COMPLETED': 'bg-emerald-50 text-emerald-600',
        'REFUNDED': 'bg-slate-100 text-slate-500'
    };
    return (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
            {status}
        </span>
    );
};

const FillRateBar = ({ percentage }: { percentage: number }) => {
    let color = 'bg-green-500';
    if (percentage > 50) color = 'bg-yellow-500';
    if (percentage > 80) color = 'bg-red-500';

    return (
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }}></div>
        </div>
    );
};

// --- MAIN ADMIN PAGE ---

const Admin = () => {
  const { tab } = useParams<{ tab: string }>();
  const activeTab = (tab || 'overview') as 'overview' | 'inventory' | 'newsletters' | 'offers' | 'moderation' | 'users' | 'finance';
  
  const [loading, setLoading] = useState(true);
  const { t } = useLanguage();
  
  // Data State
  const [users, setUsers] = useState<User[]>([]);
  const [topClients, setTopClients] = useState<User[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [inventory, setInventory] = useState<InventoryStat[]>([]);
  const [inventoryPeriod, setInventoryPeriod] = useState<'next_week' | 'next_month'>('next_week');
  const [packs, setPacks] = useState<Pack[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  
  const [newsletterConfigs, setNewsletterConfigs] = useState<NewsletterConfig[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliateOffer[]>([]);
  const [generatedPreview, setGeneratedPreview] = useState<NewsletterPreviewItem[]>([]);
  const [previewDepartment, setPreviewDepartment] = useState('33');
  const [previewCountry, setPreviewCountry] = useState('France');

  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [creditAmount, setCreditAmount] = useState(1);
  const [actionLoading, setActionLoading] = useState(false);
  
  const [packModalOpen, setPackModalOpen] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPack, setEditingPack] = useState<Pack | null>(null);
  const [affiliateModalOpen, setAffiliateModalOpen] = useState(false);
  
  const [packForm, setPackForm] = useState<Partial<Pack>>({ name: '', price: 0, credits: 1, description: '', features: [], isPopular: false });
  const [promoForm, setPromoForm] = useState<Partial<PromoCode>>({ code: '', type: PromoType.PERCENT, value: 10, maxUses: undefined, expirationDate: undefined, active: true, currentUses: 0 });
  const [affiliateForm, setAffiliateForm] = useState<Partial<AffiliateOffer>>({ title: '', body: '', ctaText: '', targetUrl: '', countries: ['All'], active: true, priority: 5 });


  useEffect(() => {
    const loadData = async () => {
        setLoading(true);
        const [u, p, pr, nc, aff, adList, txs] = await Promise.all([
            apiService.users.list(),
            apiService.packs.list(),
            apiService.promos.list(),
            apiService.newsletters.configs(),
            apiService.affiliates.list(),
            apiService.admin.listAds(),
            apiService.admin.listTransactions()
        ]);
        setUsers(u);
        setTopClients([]);
        setAds(adList.map((ad: any) => ({
          id: ad.id,
          title: ad.title,
          body: ad.body,
          department: ad.department,
          sector: ad.sector,
          status: ad.status,
          clicks: ad.clicks,
          ctr: ad.ctr,
          date: ad.createdAt,
          image: ad.imageUrl,
          ctaText: ad.ctaText,
          country: ad.country,
          dailyClicks: ad.dailyClicks ?? [],
          isPremium: ad.isPremium,
          userEmail: ad.user?.email,
          targetUrl: ad.targetUrl
        })));
        setTransactions(
          txs.map((tx: any) => ({
            id: tx.id,
            userEmail: tx.user?.email ?? 'unknown',
            amount: tx.amount,
            credits: tx.credits,
            date: new Date(tx.createdAt).toLocaleDateString('fr-FR'),
            status: tx.status,
            packName: tx.pack?.name ?? 'N/A'
          }))
        );
        setInventory([]);
        setPacks(p.map(pack => ({
          ...pack,
          features: pack.features.map(feature => feature.label)
        })));
        setPromos(pr);
        setNewsletterConfigs(nc);
        setAffiliates(aff);
        setLoading(false);
    };
    loadData();
  }, [inventoryPeriod]);

  const pendingAds = ads.filter(ad => ad.status === AdStatus.PENDING);

  // --- ACTIONS ---

  const handleModeration = async (status: AdStatus) => {
    if (!selectedAd) return;
    setActionLoading(true);
    try {
      const updated = await apiService.admin.updateAdStatus(selectedAd.id, status);
      setAds(ads.map(a => a.id === selectedAd.id ? { ...a, status: (updated as any).status } : a));
      setSelectedAd(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBanUser = async (user: User) => {
      if(!window.confirm(`Voulez-vous vraiment bannir ${user.name} ?`)) return;
      const status = user.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE';
      const updated = await apiService.users.updateStatus(user.id, status);
      setUsers(users.map(u => u.id === user.id ? updated : u));
  };

  const handleAddCredits = async () => {
      if(!selectedUser) return;
      setUsers(users.map(u => u.id === selectedUser.id ? {...u, credits: u.credits + creditAmount} : u));
      setSelectedUser(null);
  };

  const handleSavePack = async () => {
      setActionLoading(true);
      const newPack: Pack = {
          id: editingPack ? editingPack.id : `pack_${Math.random().toString(36).substr(2, 9)}`,
          name: packForm.name || 'New Pack',
          price: Number(packForm.price),
          credits: Number(packForm.credits),
          description: packForm.description || '',
          features: packForm.features || [],
          isPopular: packForm.isPopular
      };
      setPacks(prev => editingPack ? prev.map(p => p.id === editingPack.id ? newPack : p) : [...prev, newPack]);
      setPackModalOpen(false);
      setEditingPack(null);
      setActionLoading(false);
  };

  const handleDeletePack = async (id: string) => {
      if (!confirm("Supprimer ce pack ?")) return;
      setPacks(prev => prev.filter(p => p.id !== id));
  };

  const handleSavePromo = async () => {
      setActionLoading(true);
      const newPromo: PromoCode = {
          id: `promo_${Math.random().toString(36).substr(2, 9)}`,
          code: promoForm.code?.toUpperCase() || 'CODE',
          type: promoForm.type || PromoType.PERCENT,
          value: Number(promoForm.value),
          maxUses: promoForm.maxUses ? Number(promoForm.maxUses) : undefined,
          currentUses: 0,
          expirationDate: promoForm.expirationDate,
          active: promoForm.active || true
      };
      const saved = await apiService.promos.save(newPromo);
      setPromos(prev => [...prev, saved]);
      setPromoModalOpen(false);
      setActionLoading(false);
  };

  const handleDeletePromo = async (id: string) => {
       if (!confirm("Supprimer ce code promo ?")) return;
       await apiService.promos.remove(id);
       setPromos(prev => prev.filter(p => p.id !== id));
  };

  const handleSaveAffiliate = async () => {
      setActionLoading(true);
      const newAff: AffiliateOffer = {
          id: `aff_${Math.random().toString(36).substr(2, 9)}`,
          title: affiliateForm.title || '',
          body: affiliateForm.body || '',
          ctaText: affiliateForm.ctaText || 'Voir',
          targetUrl: affiliateForm.targetUrl || '',
          countries: affiliateForm.countries || ['All'],
          active: affiliateForm.active ?? true,
          priority: Number(affiliateForm.priority)
      };
      const saved = await apiService.affiliates.save(newAff);
      setAffiliates(prev => [...prev, saved as AffiliateOffer]);
      setAffiliateModalOpen(false);
      setActionLoading(false);
  };

  const handleDeleteAffiliate = async (id: string) => {
      if (!confirm("Supprimer cette offre partenaire ?")) return;
      await apiService.affiliates.remove(id);
      setAffiliates(prev => prev.filter(a => a.id !== id));
  };

  const handleRefundTransaction = async (id: string) => {
      if (!confirm("Marquer cette transaction comme remboursée ?")) return;
      setActionLoading(true);
      try {
        await apiService.admin.refundTransaction(id);
        setTransactions(transactions.map(tx => tx.id === id ? { ...tx, status: 'REFUNDED' } : tx));
      } finally {
        setActionLoading(false);
      }
  };

  const generatePreview = async () => {
      setGeneratedPreview([]); // Clear old
      setActionLoading(true);
      const items = await apiService.newsletters.preview(previewDepartment, previewCountry);
      setGeneratedPreview(items as any);
      setActionLoading(false);
  };

  if (loading) return <div className="flex h-96 items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-indigo-600"/></div>;

  return (
    <div className="space-y-8 pb-20">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
            <div className="p-3 bg-slate-900 text-white rounded-xl shadow-lg shadow-slate-900/20">
                <Shield className="w-8 h-8" />
            </div>
            <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">{t('admin.title')}</h1>
                <p className="text-slate-500 font-medium">Global Supervision & Monitoring</p>
            </div>
        </div>
      </div>

      {/* --- OVERVIEW TAB --- */}
      {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
              
              {/* TOP KPI CARDS */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <KpiCard icon={DollarSign} label="Monthly Revenue" value="12,450 €" trend="+15%" colorClass="text-emerald-600" bgClass="bg-emerald-50" />
                  <KpiCard icon={Users} label="Total Users" value={users.length} trend="+8%" colorClass="text-blue-600" bgClass="bg-blue-50" />
                  <KpiCard icon={FileText} label="Active Ads" value={ads.filter(a => a.status === AdStatus.PUBLISHED).length} trend="+24%" colorClass="text-indigo-600" bgClass="bg-indigo-50" />
                  <KpiCard icon={AlertCircle} label="Pending Review" value={pendingAds.length} colorClass="text-amber-600" bgClass="bg-amber-50" />
              </div>

              {/* CHARTS ROW */}
              <div className="grid lg:grid-cols-3 gap-8">
                  {/* Revenue Chart */}
                  <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="flex justify-between items-center mb-6">
                          <div>
                            <h3 className="font-bold text-slate-900 text-lg">Revenue Evolution</h3>
                            <p className="text-sm text-slate-500">Gross transaction volume (6 months)</p>
                          </div>
                          <select className="text-sm bg-slate-50 border border-slate-200 rounded-lg p-2">
                              <option>Last 6 months</option>
                              <option>Last Year</option>
                          </select>
                      </div>
                      <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={REVENUE_DATA}>
                                  <defs>
                                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.1}/>
                                          <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                                      </linearGradient>
                                  </defs>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0"/>
                                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} tickFormatter={(val) => `${val}€`}/>
                                  <Tooltip 
                                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                    formatter={(value) => [`${value} €`, 'Revenue']}
                                  />
                                  <Area type="monotone" dataKey="value" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                              </AreaChart>
                          </ResponsiveContainer>
                      </div>
                  </div>

                  {/* Ad Distribution */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <h3 className="font-bold text-slate-900 text-lg mb-2">Campaign Type</h3>
                      <p className="text-sm text-slate-500 mb-6">Active volume by type</p>
                      <div className="h-60">
                          <ResponsiveContainer width="100%" height="100%">
                               <PieChart>
                                  <Pie
                                    data={ADS_DISTRIBUTION_DATA}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                  >
                                      {ADS_DISTRIBUTION_DATA.map((entry, index) => (
                                          <Cell key={`cell-${index}`} fill={entry.color} />
                                      ))}
                                  </Pie>
                                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none'}} />
                                  <Legend verticalAlign="bottom" height={36}/>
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
                              <CreditCard className="w-5 h-5 text-slate-400"/>
                              Recent Transactions
                          </h3>
                          <button className="text-xs font-bold text-indigo-600 hover:text-indigo-800">View All</button>
                      </div>
                      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                          {transactions.slice(0, 5).map(tx => (
                              <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                                  <div className="flex items-center gap-3">
                                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.status === 'COMPLETED' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                          <DollarSign className="w-5 h-5"/>
                                      </div>
                                      <div>
                                          <p className="font-bold text-slate-900 text-sm">{tx.userEmail}</p>
                                          <p className="text-xs text-slate-500">{tx.packName} • {tx.date}</p>
                                      </div>
                                  </div>
                                  <div className="text-right">
                                      <p className="font-bold text-slate-900 text-sm">+{tx.amount} €</p>
                                      <span className={`text-[10px] font-bold uppercase ${tx.status === 'COMPLETED' ? 'text-green-600' : 'text-red-500'}`}>{tx.status}</span>
                                      {tx.status === 'COMPLETED' && (
                                          <button
                                            onClick={() => handleRefundTransaction(tx.id)}
                                            className="block text-[10px] font-bold text-amber-600 hover:text-amber-700 mt-1"
                                            disabled={actionLoading}
                                          >
                                            Refund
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
                              <Trophy className="w-5 h-5 text-amber-500"/>
                              Top Clients
                          </h3>
                      </div>
                      <div className="divide-y divide-slate-100">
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
                                      <p className="font-bold text-slate-900 text-sm">{new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(client.totalSpent || 0)}</p>
                                      <p className="text-xs text-slate-500">Lifetime Value</p>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* --- INVENTORY TAB --- */}
      {activeTab === 'inventory' && (
          <div className="space-y-8 animate-fade-in">
              
              {/* Header Controls */}
              <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                 <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Map className="w-5 h-5 text-indigo-500"/>
                    Inventaire & Disponibilités
                 </h2>
                 <div className="flex items-center gap-3">
                     <span className="text-sm font-medium text-slate-500">Période :</span>
                     <div className="flex bg-slate-100 p-1 rounded-lg">
                         <button 
                            onClick={() => setInventoryPeriod('next_week')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${inventoryPeriod === 'next_week' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                         >
                             Semaine pro.
                         </button>
                         <button 
                            onClick={() => setInventoryPeriod('next_month')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${inventoryPeriod === 'next_month' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                         >
                             Mois pro.
                         </button>
                     </div>
                 </div>
              </div>

              {/* KPIs Global */}
              <div className="grid md:grid-cols-3 gap-6">
                  {(() => {
                      const totalCap = inventory.reduce((acc, curr) => acc + curr.capacity, 0);
                      const totalBooked = inventory.reduce((acc, curr) => acc + curr.booked, 0);
                      const avgFillRate = totalCap > 0 ? Math.round((totalBooked / totalCap) * 100) : 0;
                      
                      return (
                          <>
                            <KpiCard icon={Activity} label="Taux Remplissage Global" value={`${avgFillRate}%`} colorClass={avgFillRate > 80 ? 'text-red-600' : 'text-green-600'} bgClass={avgFillRate > 80 ? 'bg-red-50' : 'bg-green-50'} />
                            <KpiCard icon={LayoutGrid} label="Slots Disponibles" value={totalCap - totalBooked} trend={`/${totalCap} Total`} colorClass="text-indigo-600" bgClass="bg-indigo-50" />
                            <KpiCard icon={DollarSign} label="Revenus Sécurisés" value={`${inventory.reduce((acc, curr) => acc + curr.revenue, 0)} €`} colorClass="text-amber-600" bgClass="bg-amber-50" />
                          </>
                      );
                  })()}
              </div>

              {/* Graphical Analysis */}
              <div className="grid lg:grid-cols-3 gap-8">
                  {/* Saturation Chart */}
                  <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="mb-6">
                          <h3 className="font-bold text-slate-900 text-lg">Zones sous tension</h3>
                          <p className="text-sm text-slate-500">Départements avec le taux de réservation le plus élevé.</p>
                      </div>
                      <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                              <ComposedChart data={inventory.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0"/>
                                  <XAxis type="number" domain={[0, 100]} hide />
                                  <YAxis dataKey="departmentCode" type="category" width={40} tick={{fontSize: 12, fontWeight: 'bold', fill: '#64748B'}} />
                                  <Tooltip 
                                    cursor={{fill: 'transparent'}}
                                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                    itemStyle={{color: '#1E293B', fontWeight: 'bold'}}
                                    formatter={(value: any, name: any) => name === 'fillRate' ? [`${value}%`, 'Remplissage'] : [value, name]}
                                  />
                                  <Bar dataKey="fillRate" barSize={20} radius={[0, 4, 4, 0]}>
                                    {inventory.slice(0, 8).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fillRate > 80 ? '#EF4444' : entry.fillRate > 50 ? '#F59E0B' : '#10B981'} />
                                    ))}
                                  </Bar>
                              </ComposedChart>
                          </ResponsiveContainer>
                      </div>
                  </div>

                  {/* Sector Breakdown */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="mb-6">
                          <h3 className="font-bold text-slate-900 text-lg">Demande par Secteur</h3>
                          <p className="text-sm text-slate-500">Répartition des annonces.</p>
                      </div>
                      <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                               <PieChart>
                                  <Pie
                                    data={SECTOR_DISTRIBUTION}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                  >
                                      {SECTOR_DISTRIBUTION.map((entry, index) => (
                                          <Cell key={`cell-${index}`} fill={entry.color} />
                                      ))}
                                  </Pie>
                                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none'}} />
                                  <Legend verticalAlign="bottom" height={36}/>
                               </PieChart>
                          </ResponsiveContainer>
                      </div>
                  </div>
              </div>

              {/* Detailed Inventory Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                      <h3 className="font-bold text-slate-900 flex items-center gap-2">
                          <LayoutGrid className="w-5 h-5 text-slate-500"/>
                          Détail par Département
                      </h3>
                      <button className="text-xs font-bold text-indigo-600 hover:text-indigo-800">Exporter CSV</button>
                  </div>
                  <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
                              <tr>
                                  <th className="px-6 py-4">Département</th>
                                  <th className="px-6 py-4 w-1/4">Taux de Remplissage</th>
                                  <th className="px-6 py-4 text-center">Capacité</th>
                                  <th className="px-6 py-4 text-center">Réservé</th>
                                  <th className="px-6 py-4 text-right">Revenu Est.</th>
                                  <th className="px-6 py-4 text-right">Statut</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                              {inventory.map((item) => (
                                  <tr key={item.departmentCode} className="hover:bg-slate-50/50 transition">
                                      <td className="px-6 py-4">
                                          <div className="flex items-center gap-3">
                                              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-xs">
                                                  {item.departmentCode}
                                              </div>
                                              <span className="font-bold text-slate-900">{item.departmentName}</span>
                                          </div>
                                      </td>
                                      <td className="px-6 py-4">
                                          <div className="flex flex-col gap-1">
                                              <div className="flex justify-between text-xs font-bold text-slate-600">
                                                  <span>{item.fillRate}%</span>
                                              </div>
                                              <FillRateBar percentage={item.fillRate} />
                                          </div>
                                      </td>
                                      <td className="px-6 py-4 text-center text-slate-500 font-medium">
                                          {item.capacity}
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                          <span className="font-bold text-slate-900">{item.booked}</span>
                                      </td>
                                      <td className="px-6 py-4 text-right font-bold text-slate-700">
                                          {item.revenue} €
                                      </td>
                                      <td className="px-6 py-4 text-right">
                                          {item.fillRate >= 100 ? (
                                              <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">Complet</span>
                                          ) : item.fillRate > 80 ? (
                                              <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs font-bold">Critique</span>
                                          ) : (
                                              <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Ouvert</span>
                                          )}
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </div>
          </div>
      )}

      {/* --- NEWSLETTERS TAB --- */}
      {activeTab === 'newsletters' && (
          <div className="animate-fade-in space-y-8">
              {/* SECTION: CONFIG & SCHEDULE */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                   <div className="p-6 border-b border-slate-100">
                       <h2 className="text-xl font-bold text-slate-900">{t('admin.news.schedule')}</h2>
                   </div>
                   <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
                            <tr>
                                <th className="px-6 py-4">Country</th>
                                <th className="px-6 py-4">Frequency</th>
                                <th className="px-6 py-4">Day</th>
                                <th className="px-6 py-4">Time</th>
                                <th className="px-6 py-4">Timezone</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {newsletterConfigs.map((config, i) => (
                                <tr key={i} className="hover:bg-slate-50/50">
                                    <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2">
                                        <Globe className="w-4 h-4 text-slate-400"/>
                                        {config.country}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="bg-indigo-50 text-primary px-2 py-1 rounded text-xs font-bold uppercase">{config.frequency}</span>
                                    </td>
                                    <td className="px-6 py-4 text-slate-700 font-medium">{config.day}</td>
                                    <td className="px-6 py-4 flex items-center gap-2 text-slate-700">
                                        <Clock className="w-4 h-4 text-slate-400"/>
                                        {config.time}
                                    </td>
                                    <td className="px-6 py-4 text-slate-500 text-xs">{config.timezone}</td>
                                    <td className="px-6 py-4">
                                        <div className={`w-3 h-3 rounded-full ${config.active ? 'bg-green-500' : 'bg-slate-300'}`}></div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button className="text-indigo-600 font-bold hover:underline text-xs">Modifier</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                   </table>
              </div>

              {/* SECTION: SMART GENERATOR & AFFILIATION */}
              <div className="grid lg:grid-cols-2 gap-8">
                  
                  {/* LEFT: AFFILIATE MANAGER */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-fit">
                      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                           <div>
                               <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                   <Briefcase className="w-5 h-5 text-indigo-500"/>
                                   {t('admin.affiliate.title')}
                               </h3>
                           </div>
                           <button 
                             onClick={() => {
                                 setAffiliateForm({ title: '', body: '', ctaText: '', targetUrl: '', countries: ['All'], active: true, priority: 5 });
                                 setAffiliateModalOpen(true);
                             }}
                             className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 shadow-sm"
                            >
                               <Plus className="w-4 h-4 text-slate-600"/>
                           </button>
                      </div>
                      <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                          {affiliates.map(aff => (
                              <div key={aff.id} className="p-4 hover:bg-slate-50/50">
                                  <div className="flex justify-between items-start mb-2">
                                      <h4 className="font-bold text-slate-900 text-sm">{aff.title}</h4>
                                      <button onClick={() => handleDeleteAffiliate(aff.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4"/></button>
                                  </div>
                                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">{aff.body}</p>
                                  <div className="flex items-center gap-2">
                                      <span className="bg-green-100 text-green-700 text-[10px] font-bold px-1.5 py-0.5 rounded">Prio: {aff.priority}</span>
                                      {aff.countries.map(c => (
                                          <span key={c} className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded border border-slate-200">{c}</span>
                                      ))}
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>

                  {/* RIGHT: LIVE PREVIEW & GENERATOR */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 relative">
                      <div className="flex justify-between items-center mb-6">
                           <h3 className="font-bold text-slate-900 flex items-center gap-2">
                               <Zap className="w-5 h-5 text-amber-500"/>
                               {t('admin.simulator.title')}
                           </h3>
                      </div>
                      
                      {/* Controls */}
                      <div className="flex gap-4 mb-6">
                          <select 
                            className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                            value={previewCountry}
                            onChange={(e) => setPreviewCountry(e.target.value)}
                          >
                              <option value="France">France</option>
                              <option value="Belgique">Belgique</option>
                          </select>
                          <select 
                            className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                            value={previewDepartment}
                            onChange={(e) => setPreviewDepartment(e.target.value)}
                          >
                              <option value="33">33 - Gironde</option>
                              <option value="75">75 - Paris</option>
                              <option value="69">69 - Rhône</option>
                              <option value="23">23 - Creuse (Vide)</option>
                          </select>
                          <button 
                            onClick={generatePreview}
                            disabled={actionLoading}
                            className="px-4 py-2 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 disabled:opacity-70 flex items-center gap-2"
                          >
                              {actionLoading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Shuffle className="w-4 h-4"/>}
                              Générer
                          </button>
                      </div>

                      {/* Preview Container */}
                      <div className="bg-slate-100 rounded-xl border border-slate-200 p-4 min-h-[400px]">
                          {generatedPreview.length > 0 ? (
                              <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                                  <div className="p-4 bg-slate-50 border-b border-slate-100 text-center">
                                      <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Aperçu Newsletter</p>
                                  </div>
                                  <div className="divide-y divide-slate-100">
                                      {generatedPreview.map((item, i) => (
                                          <div key={i} className={`p-4 ${item.type === 'AFFILIATE' ? 'bg-amber-50/30' : 'bg-white'}`}>
                                              <div className="flex items-center gap-2 mb-2">
                                                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${item.type === 'CLIENT' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'}`}>
                                                      {item.type === 'CLIENT' ? 'Annonceur' : 'Partenaire'}
                                                  </span>
                                                  {item.type === 'CLIENT' && (item.data as Ad).isPremium && (
                                                      <span className="text-[10px] font-bold bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded uppercase">Premium</span>
                                                  )}
                                              </div>
                                              <h4 className="font-bold text-slate-900 text-sm mb-1">{(item.data as any).title}</h4>
                                              <p className="text-xs text-slate-500 line-clamp-2">{(item.data as any).body}</p>
                                          </div>
                                      ))}
                                  </div>
                                  <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
                                      <p className="text-xs text-green-600 font-bold">
                                          Taux de remplissage : 100%
                                      </p>
                                  </div>
                              </div>
                          ) : (
                              <div className="h-full flex flex-col items-center justify-center text-slate-400 mt-20">
                                  <Mail className="w-12 h-12 mb-2 opacity-20"/>
                                  <p className="text-sm">Cliquez sur Générer pour prévisualiser le mix.</p>
                              </div>
                          )}
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default Admin;
