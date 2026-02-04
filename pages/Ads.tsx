import React, { useEffect, useState } from 'react';
import { AlertTriangle, BarChart, Filter, Loader2, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiService } from '../services/apiService';
import { Ad, User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import AdPreview from '../components/AdPreview';
import ConfirmToast from '../components/ConfirmToast';
import CampaignsTable, { getCampaignStatusOptions } from '../components/CampaignsTable';

interface AdsProps {
  user?: User | null;
}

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
        setAds([]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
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

        <CampaignsTable
          ads={filteredAds}
          onViewAd={setViewAd}
          onEditAd={openEdit}
          onCopyAd={requestCopy}
          onDeleteAd={openDeleteModal}
          extraColumns={[{
            key: 'price',
            header: t('dash.table.price'),
            width: '12%',
            render: (ad: Ad) => ad.price ? (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold bg-green-50 text-green-700 border border-green-200">
                {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(ad.price)}
              </span>
            ) : (
              <span className="text-slate-400 text-sm">--</span>
            ),
          }]}
          renderExtraActions={(ad) => (
            <button
              onClick={() => navigate(`/ads/${ad.id}`)}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition"
              title="Voir les métriques"
            >
              <BarChart className="w-4 h-4" />
            </button>
          )}
        />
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
