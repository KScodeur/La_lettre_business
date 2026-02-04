import React, { useState, useEffect, useCallback } from 'react';
import { Gavel, Check, X } from 'lucide-react';
import { apiService } from '../../../services/apiService';
import { notificationService } from '../../../services/notificationService';
import { Ad, AdStatus } from '../../../types';

export const AdminModeration = () => {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadAds = useCallback(async () => {
    setLoading(true);
    try {
      const adList = await apiService.admin.listAds();
      setAds(adList.map((ad: any) => ({
        id: ad.id,
        title: ad.title,
        body: ad.body,
        department: ad.department,
        sector: ad.sector,
        price: ad.price,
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
    } catch (error) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const pendingAds = ads.filter(ad => ad.status === AdStatus.PENDING);

  const handleModeration = async (status: AdStatus, ad: Ad) => {
    setActionLoading(true);
    try {
      const updated = await apiService.admin.updateAdStatus(ad.id, status);
      setAds(ads.map(a => a.id === ad.id ? { ...a, status: (updated as any).status } : a));

      // Envoyer la notification appropriée
      if (status === AdStatus.PUBLISHED) {
        notificationService.adApproved(ad.title);
      } else if (status === AdStatus.REJECTED) {
        notificationService.adRejected(ad.title);
      }
    } catch (error) {
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Gavel className="w-6 h-6 text-red-500" />
            Modération
          </h2>
          <p className="text-slate-500">Validez ou refusez les campagnes en attente</p>
        </div>
      </div>

      {/* Pending Ads List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-xl font-bold text-slate-900">Annonces en attente</h3>
          <p className="text-sm text-slate-500">{pendingAds.length} annonce(s) à modérer</p>
        </div>
        <div className="divide-y divide-slate-100">
          {pendingAds.length > 0 ? pendingAds.map(ad => (
            <div key={ad.id} className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50/50">
              <div className="flex-1">
                <p className="font-bold text-slate-900 text-sm">{ad.title}</p>
                <p className="text-xs text-slate-500">
                  {ad.userEmail || 'client inconnu'} • {ad.department} • {ad.sector}
                </p>
                {ad.body && (
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{ad.body}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleModeration(AdStatus.PUBLISHED, ad)}
                  disabled={actionLoading}
                  className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 disabled:opacity-70 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Publier
                </button>
                <button
                  onClick={() => handleModeration(AdStatus.REJECTED, ad)}
                  disabled={actionLoading}
                  className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 disabled:opacity-70 flex items-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Refuser
                </button>
              </div>
            </div>
          )) : (
            <div className="p-8 text-center">
              <Gavel className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">Aucune annonce en attente de modération.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
