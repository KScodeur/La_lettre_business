import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Check, 
  Crown, 
  Loader2, 
  ShieldCheck, 
  Zap
} from 'lucide-react';
import { apiService } from '../services/apiService';
import { useLanguage } from '../contexts/LanguageContext';

const Upsell = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [upgrading, setUpgrading] = useState(false);

  const handleUpgrade = async () => {
    setUpgrading(true);
    const adId = localStorage.getItem('last_ad_id');
    if (!adId) {
      console.error("Cannot upgrade: missing ad id");
      setUpgrading(false);
      return;
    }
    try {
      const { checkoutUrl } = await apiService.checkout.upsell(adId);
      if (!checkoutUrl) {
        throw new Error("Checkout URL manquante");
      }
      window.location.assign(checkoutUrl);
    } catch (error) {
      console.error("Failed to start premium upsell:", error);
      setUpgrading(false);
    }
  };

  const handleSkip = () => {
    navigate('/dashboard');
  };

  return (
    <div className="max-w-6xl mx-auto py-12 px-4">
      {/* Header */}
      <div className="text-center mb-16 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-primary text-xs font-bold uppercase tracking-wide mb-6">
          <Crown className="w-4 h-4" />
          <span>{t('upsell.badge')}</span>
        </div>
        <h1 className="text-4xl font-extrabold text-slate-900 mb-4 leading-tight">
          {t('upsell.title')}
        </h1>
        <p className="text-lg text-slate-600">
          {t('upsell.subtitle')}
        </p>
      </div>

      {/* Comparison Grid */}
      <div className="grid lg:grid-cols-2 gap-12 items-center mb-16">
        
        {/* LEFT: VISUAL COMPARISON */}
        <div className="relative">
             {/* Mock Email Container */}
             <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden relative z-10">
                {/* Fake Email Header */}
                <div className="bg-slate-50 border-b border-slate-200 p-4 flex justify-between items-center">
                    <div className="flex gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-400"></div>
                        <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                        <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    </div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('upsell.mock.newsletter')}</div>
                </div>

                <div className="p-6 bg-slate-50 space-y-6 max-h-[600px] overflow-y-auto">
                    
                    {/* PREMIUM SLOT (TOP) */}
                    <div className="relative transform hover:scale-[1.02] transition duration-500">
                        {/* Connecting Line to indicate Focus */}
                        <div className="absolute -left-10 top-1/2 -translate-y-1/2 w-8 h-0.5 bg-indigo-500 lg:block hidden"></div>
                        <div className="absolute -left-12 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-indigo-500 lg:block hidden"></div>
                        
                        <div className="bg-white rounded-xl shadow-lg border-2 border-indigo-500 p-5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                                {t('upsell.mock.featured')}
                            </div>
                            <div className="flex gap-4">
                                <div className="w-24 h-24 bg-indigo-100 rounded-lg flex-shrink-0 flex items-center justify-center">
                                    <Crown className="w-8 h-8 text-indigo-500" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-bold text-slate-900 text-lg mb-2">{t('upsell.mock.premium_ad')}</h3>
                                    <div className="space-y-2 mb-3">
                                        <div className="h-2 w-full bg-slate-100 rounded"></div>
                                        <div className="h-2 w-3/4 bg-slate-100 rounded"></div>
                                    </div>
                                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{t('upsell.mock.top_position')}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* FAKE EDITORIAL CONTENT */}
                    <div className="space-y-3 opacity-50">
                        <div className="h-3 w-1/3 bg-slate-200 rounded"></div>
                        <div className="h-2 w-full bg-slate-200 rounded"></div>
                        <div className="h-2 w-full bg-slate-200 rounded"></div>
                        <div className="h-2 w-5/6 bg-slate-200 rounded"></div>
                    </div>

                    {/* STANDARD SLOT (RANDOM) */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 opacity-70 scale-95 origin-center grayscale">
                         <div className="flex gap-3">
                            <div className="w-16 h-16 bg-slate-100 rounded-lg flex-shrink-0"></div>
                            <div className="flex-1">
                                <div className="h-4 w-2/3 bg-slate-200 rounded mb-2"></div>
                                <div className="h-2 w-full bg-slate-100 rounded mb-1"></div>
                                <div className="h-2 w-1/2 bg-slate-100 rounded"></div>
                            </div>
                        </div>
                    </div>
                </div>
             </div>
             
             {/* Decorative Elements */}
             <div className="absolute top-10 -right-10 w-40 h-40 bg-purple-500/20 rounded-full blur-3xl"></div>
             <div className="absolute bottom-10 -left-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl"></div>
        </div>

        {/* RIGHT: SALES PITCH */}
        <div className="space-y-8">
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full -mr-10 -mt-10 z-0"></div>
                
                <div className="relative z-10">
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{t('upsell.offer.title')}</h2>
                    <p className="text-slate-500 mb-8">{t('upsell.offer.subtitle')}</p>
                    
                    <ul className="space-y-4 mb-8">
                        <li className="flex items-start gap-3">
                            <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <Check className="w-4 h-4 text-indigo-600 stroke-[3]" />
                            </div>
                            <div>
                                <span className="font-bold text-slate-900">{t('upsell.offer.benefit1.title')}</span>
                                <p className="text-sm text-slate-500">{t('upsell.offer.benefit1.desc')}</p>
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                            <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <Check className="w-4 h-4 text-indigo-600 stroke-[3]" />
                            </div>
                            <div>
                                <span className="font-bold text-slate-900">{t('upsell.offer.benefit2.title')}</span>
                                <p className="text-sm text-slate-500">{t('upsell.offer.benefit2.desc')}</p>
                            </div>
                        </li>
                         <li className="flex items-start gap-3">
                            <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <Check className="w-4 h-4 text-indigo-600 stroke-[3]" />
                            </div>
                            <div>
                                <span className="font-bold text-slate-900">{t('upsell.offer.benefit3.title')}</span>
                                <p className="text-sm text-slate-500">{t('upsell.offer.benefit3.desc')}</p>
                            </div>
                        </li>
                    </ul>

                    <div className="flex flex-col gap-3">
                        <button 
                            onClick={handleUpgrade}
                            disabled={upgrading}
                            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-lg shadow-lg shadow-indigo-200 transition flex items-center justify-center gap-2 transform hover:-translate-y-1"
                        >
                            {upgrading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                                <>
                                    <Zap className="w-5 h-5 fill-white" />
                                    {t('upsell.offer.cta')}
                                </>
                            )}
                        </button>
                        <p className="text-center text-xs text-slate-400 flex items-center justify-center gap-1">
                            <ShieldCheck className="w-3 h-3" /> {t('upsell.offer.payment_note')}
                        </p>
                    </div>
                </div>
            </div>

            <div className="text-center">
                <button 
                    onClick={handleSkip}
                    className="text-slate-500 hover:text-slate-800 font-medium text-sm transition underline underline-offset-4"
                >
                    {t('upsell.skip')}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Upsell;
