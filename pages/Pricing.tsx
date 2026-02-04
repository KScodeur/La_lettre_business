import React, { useState, useEffect } from 'react';
import { Check, Rocket, Building, ShieldCheck, Zap, Loader2, Tag } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { apiService } from '../services/apiService';
import { notificationService } from '../services/notificationService';
import { User, Pack, PromoCode } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface PricingProps {
  user: User | null;
  onUpdateUser: (user: User) => void;
}

const Pricing: React.FC<PricingProps> = ({ user, onUpdateUser }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useLanguage();
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');

  // Promo Code State
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [verifyingPromo, setVerifyingPromo] = useState(false);
  const [promoError, setPromoError] = useState('');

  useEffect(() => {
      const returnTo = (location.state as { returnTo?: string } | null)?.returnTo;
      if (returnTo) {
          sessionStorage.setItem('pricing:returnTo', returnTo);
      }
      apiService.packs.list().then(data => {
          setPacks(data.map(pack => ({
            ...pack,
            features: pack.features.map(feature => feature.label)
          })));
          setLoading(false);
      }).catch(() => setLoading(false));
  }, [location.state]);

  useEffect(() => {
      if (searchParams.get('success') !== '1') return;
      const queryReturnTo = searchParams.get('returnTo');
      const returnTo = queryReturnTo || sessionStorage.getItem('pricing:returnTo');
      if (queryReturnTo) {
          sessionStorage.setItem('pricing:returnTo', queryReturnTo);
      }
      const sessionId = searchParams.get('session_id');
      const message = "Achat confirme. Vos credits ont ete mis a jour.";
      setSuccessMsg(message);
      sessionStorage.setItem('flash', message);
      const updateUser = async () => {
          try {
              // Confirm payment with backend to ensure credits are added
              // This acts as a fallback in case webhook hasn't processed yet
              if (sessionId) {
                  await apiService.checkout.confirm(sessionId);
              }
              // Refresh user data to get updated credits
              const me = await apiService.users.getMe();
              onUpdateUser(me);
              // Notification de paiement réussi
              if (me && user) {
                const creditsGained = me.credits - user.credits;
                if (creditsGained > 0) {
                  notificationService.creditsPurchased(creditsGained, me.credits);
                } else if (me.credits > 0) {
                  notificationService.paymentSuccess(me.credits);
                }
              }
          } catch (error) {
              // Even if confirm fails, try to refresh user data
              try {
                  const me = await apiService.users.getMe();
                  onUpdateUser(me);
              } catch {
                  // Ignore refresh errors here; user can reload manually.
              }
          }
          if (returnTo && returnTo !== location.pathname) {
              sessionStorage.removeItem('pricing:returnTo');
              navigate(returnTo, { replace: true });
              return;
          }
          setSearchParams({}, { replace: true });
      };
      void updateUser();
  }, [navigate, onUpdateUser, location.pathname, searchParams, setSearchParams]);

  const handleApplyPromo = async () => {
      if (!promoCode) return;
      setVerifyingPromo(true);
      setPromoError('');
      setAppliedPromo(null);

      const promo = await apiService.promos.verify(promoCode);
      if (promo) {
          setAppliedPromo(promo);
      } else {
          setPromoError(t('pricing.promo.invalid'));
      }
      setVerifyingPromo(false);
  };

  const calculatePrice = (originalPrice: number) => {
      if (!appliedPromo) return originalPrice;
      if (appliedPromo.type === 'PERCENT') {
          return Math.round(originalPrice * (1 - appliedPromo.value / 100));
      }
      if (appliedPromo.type === 'FIXED') {
          return Math.max(0, originalPrice - appliedPromo.value);
      }
      return originalPrice;
  };

  const handlePurchase = async (pack: Pack) => {
    setPurchasing(pack.id);
    
    // Calculate final credits (add bonus if applicable)
    let finalCredits = pack.credits;
    if (appliedPromo && appliedPromo.type === 'CREDIT_BONUS') {
        finalCredits += appliedPromo.value;
    }

    // Simulate API Call / Stripe
    try {
      const returnTo = (location.state as { returnTo?: string } | null)?.returnTo;
      if (returnTo) {
          sessionStorage.setItem('pricing:returnTo', returnTo);
      }
      const checkout = await apiService.checkout.pack(
        pack.id,
        appliedPromo?.code,
        returnTo ?? undefined,
      );
      window.location.href = checkout.checkoutUrl;
    } catch {
      setPurchasing(null);
      navigate('/create');
    }
  };

  if (loading) return <div className="flex h-96 justify-center items-center"><Loader2 className="w-8 h-8 animate-spin text-primary"/></div>;

  return (
    <div className="max-w-5xl mx-auto py-10">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-slate-900 mb-4">{t('pricing.title')}</h2>
        <p className="text-lg text-slate-600">{t('pricing.subtitle')}</p>
        {user && (
          <div className="mt-4 inline-block bg-indigo-50 text-primary px-4 py-2 rounded-full font-bold">
            {t('pricing.balance', { count: user.credits })}
          </div>
        )}
        {successMsg && (
          <div className="mt-4 inline-block bg-green-50 text-green-700 px-4 py-2 rounded-full font-bold">
            {successMsg}
          </div>
        )}
      </div>

      {/* PROMO CODE BAR */}
      <div className="max-w-md mx-auto mb-12">
          <div className="flex gap-2">
              <div className="relative flex-1">
                  <Tag className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder={t('pricing.promo.placeholder')}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 uppercase font-bold tracking-wider ${promoError ? 'border-red-300 bg-red-50' : appliedPromo ? 'border-green-300 bg-green-50 text-green-700' : 'border-slate-200 bg-white'}`}
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  />
              </div>
              <button 
                onClick={handleApplyPromo}
                disabled={verifyingPromo || !promoCode}
                className="px-6 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition"
              >
                  {verifyingPromo ? <Loader2 className="w-4 h-4 animate-spin"/> : t('pricing.promo.apply')}
              </button>
          </div>
          {promoError && <p className="text-red-500 text-sm mt-2 font-medium">{promoError}</p>}
          {appliedPromo && (
              <p className="text-green-600 text-sm mt-2 font-bold flex items-center gap-1">
                  <Check className="w-4 h-4"/> 
                  {t('pricing.promo.applied_label')}{' '}
                  {appliedPromo.type === 'PERCENT' ? `-${appliedPromo.value}%` : appliedPromo.type === 'FIXED' ? `-${appliedPromo.value}€` : t('pricing.promo.credit_bonus', { count: appliedPromo.value })}
              </p>
          )}
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {packs.map((pack) => {
            const finalPrice = calculatePrice(pack.price);
            const hasDiscount = finalPrice < pack.price;

            return (
                <div 
                    key={pack.id} 
                    className={`bg-white rounded-2xl p-8 border shadow-sm hover:shadow-md transition flex flex-col ${pack.isPopular ? 'border-2 border-primary relative transform md:-translate-y-4 shadow-xl' : 'border-slate-200'}`}
                >
                    {pack.isPopular && (
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                            {t('pricing.popular')}
                        </div>
                    )}
                    
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${pack.isPopular ? 'bg-indigo-50 text-primary' : 'bg-slate-100 text-slate-600'}`}>
                        {pack.credits > 5 ? <Building className="w-6 h-6" /> : pack.credits > 1 ? <Rocket className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
                    </div>
                    
                    <h3 className="text-xl font-bold text-slate-900">{pack.name}</h3>
                    <p className="text-slate-500 text-sm mb-6 h-10">{pack.description}</p>
                    
                    <div className="flex items-baseline gap-2 mb-6">
                        <span className="text-4xl font-extrabold text-slate-900">{finalPrice}€</span>
                        {hasDiscount && <span className="text-lg text-slate-400 line-through decoration-red-400">{pack.price}€</span>}
                    </div>
                    
                    <ul className="space-y-3 mb-8 flex-1">
                        {pack.features.map((feat, i) => (
                            <li key={i} className="flex gap-3 text-sm text-slate-700">
                                <Check className="w-5 h-5 text-green-500 flex-shrink-0"/> 
                                {feat}
                            </li>
                        ))}
                        {appliedPromo && appliedPromo.type === 'CREDIT_BONUS' && (
                             <li className="flex gap-3 text-sm text-green-700 font-bold animate-pulse">
                                <Check className="w-5 h-5 text-green-500 flex-shrink-0"/> 
                                {t('pricing.promo.bonus_line', { count: appliedPromo.value })}
                            </li>
                        )}
                    </ul>
                    
                    <button 
                        onClick={() => handlePurchase(pack)}
                        disabled={!!purchasing}
                        className={`w-full py-3 font-bold rounded-xl transition flex justify-center items-center gap-2 ${pack.isPopular ? 'bg-primary text-white hover:bg-primary-hover shadow-lg shadow-indigo-500/25' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                    >
                        {purchasing === pack.id ? <Loader2 className="w-4 h-4 animate-spin"/> : t('pricing.cta')}
                    </button>
                </div>
            );
        })}
      </div>

      <div className="mt-16 pt-8 border-t border-slate-200 text-center">
        <p className="text-sm text-slate-500 flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4" /> {t('pricing.secure_note')}
        </p>
      </div>
    </div>
  );
};

export default Pricing;
