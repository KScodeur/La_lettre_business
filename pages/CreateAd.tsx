
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  Wand2, 
  Image as ImageIcon, 
  Smartphone, 
  Monitor, 
  Loader2, 
  Globe, 
  Calendar, 
  Link as LinkIcon, 
  UploadCloud, 
  Info,
  X,
  MapPin,
  Users,
  Repeat,
  Lightbulb,
  ArrowRight
} from 'lucide-react';
import { apiService, resolveAssetUrl } from '../services/apiService';
import { aiService } from '../services/aiService';
import { notificationService } from '../services/notificationService';
import { useLocation, useNavigate } from 'react-router-dom';
import { Ad, User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { toastWarning, toastSuccess, toastError } from '../utils/toast';
import AdPreview from '../components/AdPreview';

const cn = (...classes: string[]) => classes.filter(Boolean).join(' ');

// Mock Data for Departments with Counts
const DEPARTMENTS_DATA = [
  { code: '33', name: 'Gironde', count: 14200 },
  { code: '75', name: 'Paris', count: 48500 },
  { code: '69', name: 'Rhône', count: 22100 },
  { code: '59', name: 'Nord', count: 18300 },
  { code: '13', name: 'Bouches-du-Rhône', count: 19800 },
  { code: '44', name: 'Loire-Atlantique', count: 11500 },
  { code: '31', name: 'Haute-Garonne', count: 13200 },
];

interface CreateAdProps {
  user: User | null;
  onUpdateUser: (user: User) => void;
}

const CreateAd: React.FC<CreateAdProps> = ({ user, onUpdateUser }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const routeState = location.state as { editAd?: Ad; mode?: 'edit' | 'copy' } | null;
  const sourceAd = routeState?.editAd;
  const mode = routeState?.mode ?? (sourceAd ? 'edit' : 'create');
  const isEditing = mode === 'edit' && Boolean(sourceAd?.id);
  const isCopy = mode === 'copy';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [submitError, setSubmitError] = useState('');
  
  // Enhanced State
  const [campaignType, setCampaignType] = useState<'spot' | 'network'>('spot');
  
  const [formData, setFormData] = useState({
    campaignName: '',
    title: '',
    body: '',
    country: 'France',
    selectedDepartments: ['33'] as string[], // Array of codes
    sector: 'Immobilier',
    price: '',
    currency: '€',
    cta: 'En savoir plus',
    targetUrl: '',
    imageUrl: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    frequency: 'once', // once, weekly, monthly
    dailyBudget: '50'
  });

  const [previewMode, setPreviewMode] = useState<'feed' | 'mail'>('feed');
  const [deviceMode, setDeviceMode] = useState<'mobile' | 'desktop'>('mobile');
  const [generatedVariants, setGeneratedVariants] = useState<any[]>([]);

  const currencies: Record<string, string> = { 'France': '€', 'USA': '$', 'UK': '£', 'Suisse': 'CHF' };
  const toDateInputValue = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  };

  useEffect(() => {
    if (!sourceAd) return;
    const departments = sourceAd.department
      ? sourceAd.department.split(',').map((value) => value.trim()).filter(Boolean)
      : [];
    const country = sourceAd.country || 'France';
    const currency = currencies[country] || '€';
    const copyPrefix = '-copy';
    const baseTitle = sourceAd.title || '';
    const copyTitle = isCopy ? `${copyPrefix} ${baseTitle}`.trim() : baseTitle;
    const startDate = toDateInputValue(sourceAd.startDate);
    const endDate = toDateInputValue(sourceAd.endDate);
    setCampaignType(departments.length > 1 ? 'network' : 'spot');
    setFormData((prev) => ({
      ...prev,
      campaignName: copyTitle || prev.campaignName,
      title: copyTitle,
      body: sourceAd.body || '',
      country,
      selectedDepartments: departments.length > 0 ? departments : prev.selectedDepartments,
      sector: sourceAd.sector || prev.sector,
      price: sourceAd.price?.toString() || prev.price,
      currency,
      cta: sourceAd.ctaText || prev.cta,
      targetUrl: sourceAd.targetUrl || '',
      imageUrl: sourceAd.imageUrl || sourceAd.image || '',
      startDate: startDate || '',
      endDate: endDate || '',
    }));
  }, [sourceAd, isCopy]);

  const estimatedAudience = useMemo(() => {
    return formData.selectedDepartments.reduce((acc, code) => {
      const dept = DEPARTMENTS_DATA.find(d => d.code === code);
      return acc + (dept ? dept.count : 0);
    }, 0);
  }, [formData.selectedDepartments]);

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const country = e.target.value;
    setFormData(prev => ({
      ...prev, 
      country, 
      currency: currencies[country] || '€',
      selectedDepartments: [] 
    }));
  };

  const handleCampaignNameChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      campaignName: value,
      title: isEditing ? value : prev.title,
    }));
  };

  const handleDepartmentToggle = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (campaignType === 'spot') {
      setFormData(prev => ({ ...prev, selectedDepartments: [value] }));
    } else {
      if (!formData.selectedDepartments.includes(value)) {
        setFormData(prev => ({ ...prev, selectedDepartments: [...prev.selectedDepartments, value] }));
      }
    }
  };

  const removeDepartment = (code: string) => {
    setFormData(prev => ({ 
      ...prev, 
      selectedDepartments: prev.selectedDepartments.filter(c => c !== code) 
    }));
  };

  const handleAI = async () => {
    setLoadingAI(true);
    const mainDept = DEPARTMENTS_DATA.find(d => d.code === formData.selectedDepartments[0])?.name || 'France';
    const variants = await aiService.generateVariants(formData.sector, mainDept);
    
    const enrichedVariants = variants.map(v => ({
      ...v,
      price: Math.floor(Math.random() * 500) + 99,
      url: `https://example.com/${formData.sector.toLowerCase()}`
    }));

    setGeneratedVariants(enrichedVariants);
    setLoadingAI(false);
  };

  const applyVariant = (v: any) => {
    setFormData(prev => ({ 
      ...prev, 
      title: v.title, 
      body: v.body, 
      cta: v.cta,
      price: v.price?.toString() || prev.price,
      targetUrl: v.url || prev.targetUrl
    }));
    setGeneratedVariants([]);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFormData(prev => ({ ...prev, imageUrl: ev.target?.result as string }));
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
     setSubmitError('');
     if (!formData.title || !formData.body || !formData.sector) {
        toastWarning("Veuillez remplir le titre, le texte et le secteur.");
        return;
     }

     if (formData.selectedDepartments.length === 0) {
        toastWarning("Veuillez sélectionner au moins un département.");
        return;
     }

     if (!isEditing && (!user || user.credits <= 0)) {
        navigate('/pricing', { state: { returnTo: `${location.pathname}${location.search}` } });
        return;
     }

     setIsPublishing(true);

      try {
        let imageUrl = formData.imageUrl;
        if (imageUrl && imageUrl.startsWith('data:')) {
          const upload = await apiService.uploads.uploadDataUrl(imageUrl);
          imageUrl = upload.url;
        }
        const trimmedTargetUrl = formData.targetUrl.trim();
        const trimmedCta = formData.cta.trim();
        const trimmedCountry = formData.country.trim();
        if (isEditing && sourceAd) {
          await apiService.ads.update(sourceAd.id, {
            title: formData.title,
            body: formData.body,
            department: formData.selectedDepartments.join(', '),
            sector: formData.sector,
            country: trimmedCountry || undefined,
            ctaText: trimmedCta || undefined,
            targetUrl: trimmedTargetUrl || undefined,
            imageUrl,
            startDate: formData.startDate ? new Date(formData.startDate).toISOString() : undefined,
            endDate: formData.endDate ? new Date(formData.endDate).toISOString() : undefined,
            price: formData.price ? parseInt(formData.price, 10) : undefined,
          });
          sessionStorage.setItem('flash', JSON.stringify({
            type: 'success',
            message: "Annonce mise a jour avec succes.",
          }));
          notificationService.adPublished(formData.title);
          navigate('/ads');
          return;
        }
        if (!formData.price) {
          toastWarning("Veuillez remplir le prix.");
          setIsPublishing(false);
          return;
        }
       const created = await apiService.ads.create({
          ...formData,
          imageUrl,
          ctaText: trimmedCta || undefined,
          targetUrl: trimmedTargetUrl || undefined,
          country: trimmedCountry || undefined,
          department: formData.selectedDepartments.join(', '),
          startDate: formData.startDate ? new Date(formData.startDate).toISOString() : undefined,
          endDate: formData.endDate ? new Date(formData.endDate).toISOString() : undefined,
          price: formData.price ? parseInt(formData.price, 10) : undefined,
        });
       if (user) {
         onUpdateUser({ ...user, credits: Math.max(0, user.credits - 1) });
         // Notification crédits bas si moins de 3 crédits restants
         if (user.credits - 1 <= 3 && user.credits - 1 > 0) {
           notificationService.creditsLow(user.credits - 1);
         }
       }
       localStorage.setItem('last_ad_id', created.id);
       sessionStorage.setItem('flash', JSON.stringify({
         type: 'success',
         message: "Annonce publiee avec succes.",
       }));
       notificationService.adPending(formData.title);
       navigate('/upsell');

     } catch (error) {
       const message = error instanceof Error ? error.message : "Erreur lors de la publication.";
       setSubmitError(message);
       sessionStorage.setItem('flash', JSON.stringify({
         type: 'error',
         message,
       }));
       setIsPublishing(false);
     }
  };

  const hasCredits = user && user.credits > 0;
  const canPublish = isEditing || hasCredits;

  return (
    <div className="flex flex-col xl:flex-row h-[calc(100vh-80px)] -m-6 bg-slate-50 relative">
      
      {/* --- LEFT COLUMN: EDITOR --- */}
      <div className="w-full xl:w-7/12 p-6 lg:p-10 overflow-y-auto border-r border-slate-200 bg-white">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
            <div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {isEditing ? "Modifier l'annonce" : t('create.title')}
                </h2>
                <p className="text-slate-500 text-sm">
                  {isEditing ? "Mettez a jour votre annonce existante." : t('create.subtitle')}
                </p>
            </div>
            <div className="flex items-center gap-4">
                 <div className="bg-indigo-50 px-3 py-1.5 rounded-lg flex items-center gap-2 border border-indigo-100">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                    <span className="text-xs font-bold text-primary">{t('create.credits_available', { count: user?.credits || 0 })}</span>
                 </div>
            </div>
        </div>

        {submitError && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 font-semibold max-w-3xl">
            {submitError}
          </div>
        )}

        <div className="space-y-8 max-w-3xl">

          {/* MODE SELECTION */}
          <div className="grid grid-cols-2 gap-4">
              <div 
                onClick={() => { setCampaignType('spot'); setFormData(prev => ({...prev, frequency: 'once', selectedDepartments: ['33']})) }}
                className={cn(
                  "p-4 rounded-xl border-2 cursor-pointer transition flex flex-col gap-2 relative",
                  campaignType === 'spot' ? "border-primary bg-indigo-50" : "border-slate-200 hover:border-slate-300"
                )}
              >
                  {campaignType === 'spot' && <div className="absolute top-2 right-2 w-4 h-4 bg-primary rounded-full border-2 border-white"></div>}
                  <MapPin className={cn("w-6 h-6", campaignType === 'spot' ? "text-primary" : "text-slate-400")} />
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{t('create.mode.spot')}</h3>
                    <p className="text-xs text-slate-500">{t('create.mode.spot.desc')}</p>
                  </div>
              </div>
              <div 
                onClick={() => setCampaignType('network')}
                className={cn(
                  "p-4 rounded-xl border-2 cursor-pointer transition flex flex-col gap-2 relative",
                  campaignType === 'network' ? "border-primary bg-indigo-50" : "border-slate-200 hover:border-slate-300"
                )}
              >
                  {campaignType === 'network' && <div className="absolute top-2 right-2 w-4 h-4 bg-primary rounded-full border-2 border-white"></div>}
                  <Globe className={cn("w-6 h-6", campaignType === 'network' ? "text-primary" : "text-slate-400")} />
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{t('create.mode.network')}</h3>
                    <p className="text-xs text-slate-500">{t('create.mode.network.desc')}</p>
                  </div>
              </div>
          </div>
          
          {/* STEP 1: CONFIGURATION */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-primary font-bold text-sm">1</div>
                <h3 className="font-bold text-slate-900">{t('create.step1.title')}</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.campaign_name')}</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Summer Sales"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition font-medium"
                      value={isEditing ? formData.title : formData.campaignName}
                      onChange={e => handleCampaignNameChange(e.target.value)}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.country')}</label>
                    <div className="relative">
                        <Globe className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                        <select 
                          className="w-full pl-10 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                          value={formData.country}
                          onChange={handleCountryChange}
                        >
                          <option value="France">France</option>
                          <option value="Suisse">Suisse</option>
                          <option value="Belgique">Belgique</option>
                          <option value="Canada">Canada</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.sector')}</label>
                    <select 
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={formData.sector}
                        onChange={e => setFormData({...formData, sector: e.target.value})}
                    >
                        <option value="Immobilier">Immobilier & Construction</option>
                        <option value="Tech / Logiciel">SaaS & Tech</option>
                        <option value="Services">Services</option>
                        <option value="Retail">Commerce & Retail</option>
                    </select>
                </div>

                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                      {t('create.label.zone')}
                    </label>
                    <select 
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                        onChange={handleDepartmentToggle}
                        value={campaignType === 'spot' && formData.selectedDepartments.length > 0 ? formData.selectedDepartments[0] : ''}
                    >
                        <option value="" disabled>Select...</option>
                        {DEPARTMENTS_DATA.map(dept => (
                          <option key={dept.code} value={dept.code}>
                            {dept.code} - {dept.name} ({new Intl.NumberFormat('fr-FR').format(dept.count)} pro)
                          </option>
                        ))}
                    </select>
                </div>
                
                {campaignType === 'network' && formData.selectedDepartments.length > 0 && (
                  <div className="md:col-span-2 flex flex-wrap gap-2">
                    {formData.selectedDepartments.map(code => {
                       const dept = DEPARTMENTS_DATA.find(d => d.code === code);
                       return (
                         <div key={code} className="bg-indigo-100 text-primary px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 animate-fade-in">
                            {code} - {dept?.name} ({dept ? new Intl.NumberFormat('fr-FR').format(dept.count) : '0'} pro)
                            <button onClick={() => removeDepartment(code)} className="hover:text-indigo-800"><X className="w-3 h-3"/></button>
                         </div>
                       );
                    })}
                  </div>
                )}

                <div className="md:col-span-2 bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                   <div className="bg-blue-100 p-2 rounded-lg">
                      <Users className="w-5 h-5 text-blue-600" />
                   </div>
                   <div>
                      <h4 className="font-bold text-blue-900 text-sm mb-1">{t('create.audience.impact')}</h4>
                      <p className="text-sm text-blue-800 leading-snug">
                         {t('create.audience.desc', { count: new Intl.NumberFormat('fr-FR').format(estimatedAudience) })}
                      </p>
                   </div>
                </div>

            </div>
          </section>

          {/* STEP 2: CREATIVE CONTENT */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6">
                <button 
                    onClick={handleAI}
                    disabled={loadingAI}
                    className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-2 rounded-full font-bold text-sm shadow-lg hover:shadow-indigo-500/25 transition disabled:opacity-70 transform hover:-translate-y-0.5"
                >
                    {loadingAI ? <Loader2 className="w-4 h-4 animate-spin"/> : <Wand2 className="w-4 h-4"/>} 
                    <span>{t('create.btn.ai_generate')}</span>
                </button>
            </div>

            <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-primary font-bold text-sm">2</div>
                <h3 className="font-bold text-slate-900">{t('create.step2.title')}</h3>
            </div>

             {generatedVariants.length > 0 && (
              <div className="mb-6 grid gap-3 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 animate-fade-in-down">
                <div className="flex justify-between items-center mb-2">
                    <p className="text-xs font-bold text-indigo-800 uppercase tracking-wide flex items-center gap-2">
                        <Wand2 className="w-3 h-3" /> Suggestions
                    </p>
                    <button onClick={() => setGeneratedVariants([])} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4"/></button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {generatedVariants.map((v, i) => (
                    <div 
                        key={i} 
                        onClick={() => applyVariant(v)} 
                        className="bg-white p-3 rounded-lg border border-indigo-100 hover:border-primary cursor-pointer transition shadow-sm hover:shadow-md group flex flex-col justify-between"
                    >
                        <div>
                            <span className="font-bold text-slate-900 text-sm line-clamp-2 mb-1 group-hover:text-primary transition">{v.title}</span>
                            <span className="text-slate-500 text-xs line-clamp-3 mb-2">{v.body}</span>
                        </div>
                        <div className="mt-2 pt-2 border-t border-slate-50 flex justify-between items-center text-xs">
                             <span className="font-bold text-slate-700">{v.price}{formData.currency}</span>
                             <span className="text-indigo-600 font-medium">Apply</span>
                        </div>
                    </div>
                    ))}
                </div>
              </div>
            )}

            <div className="space-y-5">
                <div>
                    <div className="flex justify-between">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.ad_title')}</label>
                        <span className={`text-xs ${formData.title.length > 60 ? 'text-red-500' : 'text-slate-400'}`}>{formData.title.length}/60</span>
                    </div>
                    <input 
                      type="text" 
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      placeholder="..."
                      value={formData.title}
                      onChange={e => setFormData({...formData, title: e.target.value})}
                    />
                </div>

                <div className="grid grid-cols-2 gap-5">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.price')}</label>
                        <div className="relative">
                            <div className="absolute left-3 top-3 text-slate-500 font-bold">{formData.currency}</div>
                            <input 
                                type="number" 
                                className="w-full pl-8 p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="499"
                                value={formData.price}
                                onChange={e => setFormData({...formData, price: e.target.value})}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.cta')}</label>
                        <select 
                            className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={formData.cta}
                            onChange={e => setFormData({...formData, cta: e.target.value})}
                        >
                            <option value="En savoir plus">En savoir plus</option>
                            <option value="Acheter maintenant">Acheter maintenant</option>
                            <option value="S'inscrire">S'inscrire</option>
                            <option value="Demander un devis">Demander un devis</option>
                        </select>
                    </div>
                </div>

                <div>
                    <div className="flex justify-between">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.body')}</label>
                        <span className={`text-xs ${formData.body.length > 280 ? 'text-amber-500' : 'text-slate-400'}`}>{formData.body.length}/280</span>
                    </div>
                    <textarea 
                      rows={5}
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                      placeholder="..."
                      value={formData.body}
                      onChange={e => setFormData({...formData, body: e.target.value})}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.url')}</label>
                    <div className="relative">
                        <LinkIcon className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                        <input 
                            type="url" 
                            className="w-full pl-10 p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-blue-600 underline-offset-2"
                            placeholder="https://votre-site.com/offre"
                            value={formData.targetUrl}
                            onChange={e => setFormData({...formData, targetUrl: e.target.value})}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.image')}</label>
                    <div 
                        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                        onDragLeave={() => setIsDragOver(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setIsDragOver(false);
                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                const reader = new FileReader();
                                reader.onload = (ev) => setFormData(prev => ({ ...prev, imageUrl: ev.target?.result as string }));
                                reader.readAsDataURL(e.dataTransfer.files[0]);
                            }
                        }}
                        className={cn(
                            "border-2 border-dashed rounded-xl p-8 text-center transition duration-200 cursor-pointer relative overflow-hidden group",
                            isDragOver ? "border-primary bg-indigo-50" : "border-slate-300 bg-slate-50 hover:bg-slate-100"
                        )}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                        
                        {formData.imageUrl ? (
                            <div className="relative h-48 w-full group-hover:opacity-90 transition">
                                <img src={resolveAssetUrl(formData.imageUrl)} alt="Preview" className="h-full w-full object-contain rounded-lg shadow-sm" />
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto">
                                    <UploadCloud className="w-6 h-6 text-primary" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-700">{t('create.image.drag')}</p>
                                    <p className="text-xs text-slate-400 mt-1">JPG, PNG, WEBP (Max 5Mo)</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
          </section>

          {/* STEP 3: SCHEDULE */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
             <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-primary font-bold text-sm">3</div>
                <h3 className="font-bold text-slate-900">{t('create.step3.title')}</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-5">
                {campaignType === 'network' && (
                  <div className="col-span-2">
                     <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.frequency')}</label>
                     <div className="relative">
                        <Repeat className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                        <select 
                            className="w-full pl-10 p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={formData.frequency}
                            onChange={e => setFormData({...formData, frequency: e.target.value})}
                        >
                            <option value="once">Once (Spot)</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                        </select>
                     </div>
                  </div>
                )}

                <div>
                   <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">{t('create.label.start_date')}</label>
                   <div className="relative">
                       <Calendar className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                       <input 
                          type="date"
                          className="w-full pl-10 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={formData.startDate}
                          onChange={e => setFormData({...formData, startDate: e.target.value})}
                       />
                   </div>
                </div>
            </div>
          </section>
        </div>

        {/* Action Bar */}
        <div className="mt-10 pt-6 border-t border-slate-200 flex justify-end gap-4 pb-20">
             <button onClick={() => navigate('/dashboard')} className="px-6 py-3 font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition">
                {t('common.cancel')}
             </button>
             
             {canPublish ? (
               <button 
                onClick={handleSubmit} 
                disabled={isPublishing}
                className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 shadow-xl shadow-slate-900/10 flex items-center gap-2 transform hover:-translate-y-1 transition disabled:opacity-70"
               >
                  {isPublishing ? <Loader2 className="w-4 h-4 animate-spin"/> : (isEditing ? "Mettre a jour" : t('create.btn.publish'))}
               </button>
             ) : (
               <button 
                onClick={() => navigate('/pricing', { state: { returnTo: `${location.pathname}${location.search}` } })} 
                className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-hover shadow-xl shadow-indigo-500/20 flex items-center gap-2 transform hover:-translate-y-1 transition"
               >
                  {t('nav.buy_pack')}
                  <ArrowRight className="w-4 h-4" />
               </button>
             )}
        </div>
      </div>

      {/* --- RIGHT COLUMN: PREVIEW (Visual - Less text) --- */}
      <div className="hidden xl:flex w-5/12 bg-slate-100 p-8 flex-col items-center border-l border-slate-200 relative">
        <div className="sticky top-8 w-full max-w-[420px]">
            {/* Toolbar */}
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-500 uppercase text-xs tracking-wider">Live Preview</h3>
            </div>

            <AdPreview
              campaignName={formData.campaignName}
              body={formData.body}
              imageUrl={formData.imageUrl}
              price={formData.price}
              currency={formData.currency}
              cta={formData.cta}
              targetUrl={formData.targetUrl}
              country={formData.country}
              deviceMode={deviceMode}
            />
        </div>
      </div>
    </div>
  );
};

export default CreateAd;
