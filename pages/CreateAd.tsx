
import React, { useState, useRef, useMemo } from 'react';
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
import { apiService } from '../services/apiService';
import { aiService } from '../services/aiService';
import { useNavigate } from 'react-router-dom';
import { User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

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
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  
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
     if (!formData.title || !formData.price) {
        alert("Veuillez remplir au moins le titre et le prix.");
        return;
     }

     if (formData.selectedDepartments.length === 0) {
        alert("Veuillez sélectionner au moins un département.");
        return;
     }

     if (!user || user.credits <= 0) {
        navigate('/pricing');
        return;
     }

     setIsPublishing(true);

     try {
       let imageUrl = formData.imageUrl;
       if (imageUrl && imageUrl.startsWith('data:')) {
         const upload = await apiService.uploads.uploadDataUrl(imageUrl);
         imageUrl = upload.url;
       }
       const created = await apiService.ads.create({
         ...formData,
         imageUrl,
         department: formData.selectedDepartments.join(', '),
         startDate: formData.startDate ? new Date(formData.startDate).toISOString() : undefined,
         endDate: formData.endDate ? new Date(formData.endDate).toISOString() : undefined,
       });
       if (user) {
         onUpdateUser({ ...user, credits: Math.max(0, user.credits - 1) });
       }
       localStorage.setItem('last_ad_id', created.id);
       navigate('/upsell');

     } catch (error) {
       alert("Erreur lors de la publication.");
       setIsPublishing(false);
     }
  };

  const hasCredits = user && user.credits > 0;

  return (
    <div className="flex flex-col xl:flex-row h-[calc(100vh-80px)] -m-6 bg-slate-50 relative">
      
      {/* --- LEFT COLUMN: EDITOR --- */}
      <div className="w-full xl:w-7/12 p-6 lg:p-10 overflow-y-auto border-r border-slate-200 bg-white">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
            <div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{t('create.title')}</h2>
                <p className="text-slate-500 text-sm">{t('create.subtitle')}</p>
            </div>
            <div className="flex items-center gap-4">
                 <div className="bg-indigo-50 px-3 py-1.5 rounded-lg flex items-center gap-2 border border-indigo-100">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                    <span className="text-xs font-bold text-primary">{t('create.credits_available', { count: user?.credits || 0 })}</span>
                 </div>
            </div>
        </div>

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
                      value={formData.campaignName}
                      onChange={e => setFormData({...formData, campaignName: e.target.value})}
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
                            {dept.code} - {dept.name} ({new Intl.NumberFormat('fr-FR').format(dept.count)})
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
                            {code} - {dept?.name}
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
                                <img src={formData.imageUrl} alt="Preview" className="h-full w-full object-contain rounded-lg shadow-sm" />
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
             
             {hasCredits ? (
               <button 
                onClick={handleSubmit} 
                disabled={isPublishing}
                className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 shadow-xl shadow-slate-900/10 flex items-center gap-2 transform hover:-translate-y-1 transition disabled:opacity-70"
               >
                  {isPublishing ? <Loader2 className="w-4 h-4 animate-spin"/> : t('create.btn.publish')}
               </button>
             ) : (
               <button 
                onClick={() => navigate('/pricing')} 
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

            {/* PREVIEW CONTAINER */}
            <div className={cn(
                "bg-white rounded-[2rem] shadow-2xl border-4 border-slate-900 overflow-hidden transition-all duration-500 mx-auto",
                deviceMode === 'mobile' ? "w-[375px] min-h-[667px]" : "w-[600px] min-h-[400px] rounded-xl"
            )}>
                {/* Visual Preview logic (same as before but simplified for length) */}
                <div className="bg-slate-50 h-full overflow-y-auto pb-10">
                        {/* Fake Header */}
                        <div className="bg-white p-4 border-b border-slate-200 flex justify-between items-center mb-4">
                            <span className="font-bold text-indigo-600">BusinessFeed</span>
                            <div className="w-8 h-8 bg-slate-200 rounded-full"></div>
                        </div>

                        {/* THE AD CARD */}
                        <div className="bg-white mb-4 border-y border-slate-200">
                            {/* Card Header */}
                            <div className="p-4 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">
                                    {formData.campaignName ? formData.campaignName.charAt(0) : 'B'}
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-900 text-sm leading-none">{formData.campaignName || 'Votre Entreprise'}</h4>
                                    <p className="text-xs text-slate-500 mt-1">Sponsored • <Globe className="w-3 h-3 inline"/> {formData.country}</p>
                                </div>
                            </div>

                            {/* Card Text */}
                            <div className="px-4 pb-3">
                                <p className="text-sm text-slate-800 whitespace-pre-line">
                                    {formData.body || "Ad text will appear here."}
                                </p>
                            </div>

                            {/* Card Image */}
                            <div className="relative bg-slate-100 aspect-[1.91/1] overflow-hidden group cursor-pointer">
                                {formData.imageUrl ? (
                                    <img src={formData.imageUrl} alt="Ad Creative" className="w-full h-full object-cover transition duration-700 group-hover:scale-105" />
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-slate-300">
                                        <ImageIcon className="w-12 h-12 mb-2" />
                                    </div>
                                )}
                                
                                {/* Price Tag Overlay */}
                                {formData.price && (
                                    <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur text-white px-3 py-1.5 rounded-lg font-bold text-sm shadow-lg flex items-center gap-1">
                                        <span>{formData.price}</span>
                                        <span className="text-xs text-slate-300">{formData.currency}</span>
                                    </div>
                                )}
                            </div>

                            {/* Card Footer (CTA) */}
                            <div className="p-4 bg-slate-50 flex justify-between items-center border-t border-slate-100">
                                <div className="text-xs text-slate-500 uppercase tracking-wide font-bold truncate max-w-[200px]">
                                    {formData.targetUrl ? new URL(formData.targetUrl).hostname : 'business-letter.com'}
                                </div>
                                <button className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-sm font-bold transition">
                                    {formData.cta}
                                </button>
                            </div>
                        </div>
                    </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CreateAd;
