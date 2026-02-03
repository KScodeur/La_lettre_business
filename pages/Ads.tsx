import React, { useEffect, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { AlertTriangle, BarChart, Copy, Crown, Eye, Filter, Loader2, MapPin, Pencil, Trash2, X, Zap } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiService } from '../services/apiService';
import { Ad, AdStatus, User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import AdPreview from '../components/AdPreview';
import ConfirmToast from '../components/ConfirmToast';

interface AdsProps {
  user?: User | null;
}

const getStatusStyle = (status: AdStatus) => {
  switch (status) {
    case AdStatus.PUBLISHED: return 'bg-green-50 text-green-700 border-green-200';
    case AdStatus.SCHEDULED: return 'bg-blue-50 text-blue-700 border-blue-200';
    case AdStatus.PENDING: return 'bg-amber-50 text-amber-700 border-amber-200';
    default: return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

const Ads: React.FC<AdsProps> = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: 'All',
    country: 'All',
    department: 'All',
    sector: 'All',
  });
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [adToDelete, setAdToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewAd, setViewAd] = useState<Ad | null>(null);
  const [copyCandidate, setCopyCandidate] = useState<Ad | null>(null);

  const fetchAds = () => {
    setLoading(true);
    apiService.ads.list()
      .then((result) => {
        setAds(result);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Unexpected error fetching ads:', error);
        setAds([]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAds();
  }, [location.key]);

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

  const requestCopy = (ad: Ad) => {
    if (!user || user.credits <= 0) {
      navigate('/pricing', { state: { returnTo: `${location.pathname}${location.search}` } });
      return;
    }
    setCopyCandidate(ad);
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

  if (loading) return <div className="flex justify-center items-center h-96"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-900">{t('nav.ads')}</h3>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-wrap gap-3 items-center">
          <div className="flex items-center text-slate-400 mr-2">
            <Filter className="w-4 h-4" />
          </div>

          <select
            className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="All">Tous statuts</option>
            {uniqueStatuses.filter(s => s !== 'All').map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select
            className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            value={filters.country}
            onChange={(e) => setFilters({ ...filters, country: e.target.value })}
          >
            <option value="All">Tous pays</option>
            {uniqueCountries.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select
            className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            value={filters.department}
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
          >
            <option value="All">Tous departements</option>
            {uniqueDepartments.filter(d => d !== 'All').map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          <select
            className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            value={filters.sector}
            onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
          >
            <option value="All">Tous secteurs</option>
            {uniqueSectors.filter(s => s !== 'All').map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
              <tr>
                <th className="px-6 py-4">{t('dash.table.ad')}</th>
                <th className="px-6 py-4">{t('dash.table.target')}</th>
                <th className="px-6 py-4">Prix</th>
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
                      {ad.price ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold bg-green-50 text-green-700 border border-green-200">
                          {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(ad.price)}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-sm">--</span>
                      )}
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
                          <div className={`h-full rounded-full ${ad.isPremium ? 'bg-amber-500' : 'bg-green-500'}`} style={{ width: `${Math.min(ad.ctr * 10, 100)}%` }}></div>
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
                          onClick={() => navigate(`/ads/${ad.id}`)}
                          className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition"
                          title="Voir les métriques"
                        >
                          <BarChart className="w-4 h-4" />
                        </button>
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
                          onClick={() => requestCopy(ad)}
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
                    Aucune annonce.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}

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
                price={viewAd.price?.toString()}
                currency="€"
                cta={viewAd.ctaText || 'En savoir plus'}
                targetUrl={viewAd.targetUrl}
                country={viewAd.country || 'France'}
                deviceMode="mobile"
              />
            </div>
          </div>
        </div>
      )}

      {copyCandidate && (
        <ConfirmToast
          title="Copier cette annonce ?"
          description="La copie sera creee lorsque vous validerez le formulaire."
          confirmLabel="Continuer"
          cancelLabel={t('common.cancel')}
          onCancel={() => setCopyCandidate(null)}
          onConfirm={() => {
            const ad = copyCandidate;
            setCopyCandidate(null);
            navigate('/create', { state: { editAd: ad, mode: 'copy' } });
          }}
        />
      )}
    </div>
  );
};

export default Ads;
