
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Send, 
  CheckCircle, 
  Zap, 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  BarChart3, 
  Target, 
  MapPin, 
  ChevronDown,
  Play,
  Star,
  Users,
  MousePointer,
  Wand2,
  Rocket
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageSelector from '../components/LanguageSelector';

const Landing = () => {
  const navigate = useNavigate();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const { t } = useLanguage();

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-white font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* --- HEADER --- */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-2xl tracking-tight text-slate-900 cursor-pointer" onClick={() => navigate('/')}>
            <div className="bg-primary/10 p-2 rounded-xl">
              <Send className="text-primary w-6 h-6" />
            </div>
            <span>{t('app.name')}</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 font-medium text-slate-600 text-sm">
            <a href="#features" className="hover:text-primary transition">{t('landing.nav.features')}</a>
            <a href="#process" className="hover:text-primary transition">{t('landing.nav.process')}</a>
            <a href="#pricing" className="hover:text-primary transition">{t('landing.nav.pricing')}</a>
          </nav>
          <div className="flex items-center gap-4">
             <LanguageSelector variant="minimal" />
             <button onClick={() => navigate('/login')} className="hidden md:block text-slate-600 font-semibold hover:text-primary transition text-sm">{t('nav.login')}</button>
             <button onClick={() => navigate('/login')} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl font-semibold hover:bg-slate-800 transition shadow-lg shadow-slate-900/20 text-sm flex items-center gap-2 group">
                {t('nav.start')} 
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
             </button>
          </div>
        </div>
      </header>

      {/* --- HERO SECTION --- */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full z-0 pointer-events-none">
          <div className="absolute top-20 left-10 w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl mix-blend-multiply animate-blob"></div>
          <div className="absolute top-20 right-10 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl mix-blend-multiply animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-0 left-1/2 w-[800px] h-[400px] bg-slate-100/50 rounded-full blur-3xl -translate-x-1/2"></div>
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-primary text-xs font-bold uppercase tracking-wide mb-8 animate-fade-in-up shadow-sm cursor-pointer hover:bg-indigo-100 transition">
            <Sparkles className="w-3 h-3" />
            <span>{t('landing.badge')}</span>
            <ChevronDown className="w-3 h-3 ml-1" />
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-6 max-w-5xl mx-auto">
            {t('landing.hero.title')}
          </h1>
          
          <p className="text-xl text-slate-500 mb-10 max-w-2xl mx-auto leading-relaxed">
            {t('landing.hero.subtitle')}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button onClick={() => navigate('/login')} className="w-full sm:w-auto px-8 py-4 bg-primary text-white rounded-xl font-bold hover:bg-primary-hover transition shadow-xl shadow-indigo-500/25 flex items-center justify-center gap-2 text-lg transform hover:-translate-y-1">
              {t('landing.hero.cta')}
              <ArrowRight className="w-5 h-5" />
            </button>
            <button className="w-full sm:w-auto px-8 py-4 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition flex items-center justify-center gap-2 text-lg">
              <Play className="w-5 h-5 fill-slate-700" />
              {t('landing.hero.demo')}
            </button>
          </div>

          {/* Abstract Dashboard Preview */}
          <div className="relative max-w-5xl mx-auto animate-fade-in-up" style={{animationDelay: '0.2s'}}>
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl blur opacity-20"></div>
            <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden aspect-[16/9] md:aspect-[21/9] flex group">
               {/* Left Sidebar Mock */}
               <div className="hidden md:flex w-16 border-r border-slate-100 flex-col items-center py-6 gap-6 bg-slate-50/50">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600"></div>
                  <div className="w-8 h-8 rounded-lg bg-slate-200"></div>
                  <div className="w-8 h-8 rounded-lg bg-slate-200"></div>
                  <div className="w-8 h-8 rounded-lg bg-slate-200"></div>
               </div>
               
               {/* Main Content Mock */}
               <div className="flex-1 p-8 bg-slate-50/30">
                  <div className="flex justify-between items-center mb-8">
                     <div>
                        <div className="h-6 w-32 bg-slate-200 rounded mb-2"></div>
                        <div className="h-4 w-48 bg-slate-100 rounded"></div>
                     </div>
                     <div className="flex gap-2">
                        <div className="h-8 w-24 bg-white border border-slate-200 rounded-lg"></div>
                        <div className="h-8 w-8 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-200"></div>
                     </div>
                  </div>

                  <div className="grid grid-cols-3 gap-6 mb-8">
                     {[1, 2, 3].map(i => (
                        <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                           <div className="flex justify-between mb-2">
                              <div className="h-8 w-8 rounded-full bg-indigo-50"></div>
                              <div className="h-4 w-12 bg-green-50 rounded-full"></div>
                           </div>
                           <div className="h-6 w-16 bg-slate-900 rounded mb-1"></div>
                           <div className="h-3 w-24 bg-slate-200 rounded"></div>
                        </div>
                     ))}
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex items-center justify-center relative overflow-hidden">
                      <div className="absolute inset-0 bg-slate-50/50"></div>
                      <div className="relative z-10 text-center">
                          <div className="w-16 h-16 bg-white rounded-full shadow-lg flex items-center justify-center mx-auto mb-4 text-indigo-500">
                             <Play className="w-6 h-6 fill-indigo-500 ml-1" />
                          </div>
                          <p className="text-sm font-bold text-slate-400">{t('landing.demo_teaser')}</p>
                      </div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- SOCIAL PROOF --- */}
      <section className="py-10 border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-8">{t('landing.social.trust')}</p>
          <div className="flex flex-wrap justify-center items-center gap-12 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
            {['Hexa Construct', 'Nova Services', 'TechFlow', 'Lyon Immo', 'Sud Compta'].map((logo, i) => (
              <div key={i} className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <div className="w-6 h-6 bg-slate-800 rounded-md"></div>
                {logo}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- HOW IT WORKS (NEW SECTION) --- */}
      <section id="process" className="py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-6">
           <div className="text-center mb-16 max-w-3xl mx-auto">
             <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">{t('landing.steps.title')}</h2>
             <p className="text-lg text-slate-500">{t('landing.steps.subtitle')}</p>
           </div>

           <div className="grid md:grid-cols-3 gap-12 relative">
              {/* Connector Line */}
              <div className="absolute top-12 left-0 w-full h-0.5 bg-slate-100 hidden md:block -z-10 transform scale-x-75"></div>

              <div className="flex flex-col items-center text-center group">
                 <div className="w-24 h-24 bg-white border border-slate-100 shadow-xl shadow-indigo-500/5 rounded-2xl flex items-center justify-center mb-6 group-hover:-translate-y-2 transition duration-300 relative">
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-slate-900 text-white rounded-full flex items-center justify-center font-bold border-4 border-white">1</div>
                    <Target className="w-10 h-10 text-indigo-600" />
                 </div>
                 <h3 className="text-xl font-bold text-slate-900 mb-3">{t('landing.step1.title')}</h3>
                 <p className="text-slate-500 leading-relaxed">{t('landing.step1.desc')}</p>
              </div>

              <div className="flex flex-col items-center text-center group">
                 <div className="w-24 h-24 bg-white border border-slate-100 shadow-xl shadow-purple-500/5 rounded-2xl flex items-center justify-center mb-6 group-hover:-translate-y-2 transition duration-300 relative">
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-slate-900 text-white rounded-full flex items-center justify-center font-bold border-4 border-white">2</div>
                    <Wand2 className="w-10 h-10 text-purple-600" />
                 </div>
                 <h3 className="text-xl font-bold text-slate-900 mb-3">{t('landing.step2.title')}</h3>
                 <p className="text-slate-500 leading-relaxed">{t('landing.step2.desc')}</p>
              </div>

              <div className="flex flex-col items-center text-center group">
                 <div className="w-24 h-24 bg-white border border-slate-100 shadow-xl shadow-green-500/5 rounded-2xl flex items-center justify-center mb-6 group-hover:-translate-y-2 transition duration-300 relative">
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-slate-900 text-white rounded-full flex items-center justify-center font-bold border-4 border-white">3</div>
                    <Rocket className="w-10 h-10 text-green-600" />
                 </div>
                 <h3 className="text-xl font-bold text-slate-900 mb-3">{t('landing.step3.title')}</h3>
                 <p className="text-slate-500 leading-relaxed">{t('landing.step3.desc')}</p>
              </div>
           </div>
        </div>
      </section>

      {/* --- BENTO GRID FEATURES --- */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">{t('landing.features.title')}</h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">{t('landing.features.subtitle')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[340px]">
            
            {/* Feature 1: AI Writer (Large) */}
            <div className="md:col-span-2 bg-white rounded-[2rem] p-10 border border-slate-200 relative overflow-hidden group hover:shadow-2xl hover:shadow-indigo-500/10 transition duration-500">
               <div className="absolute top-0 right-0 p-12 opacity-5 group-hover:opacity-10 transition duration-500 transform group-hover:scale-110 origin-top-right">
                  <Sparkles className="w-64 h-64 text-indigo-600" />
               </div>
               <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6">
                      <Zap className="w-7 h-7 text-indigo-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-3">{t('landing.features.ai')}</h3>
                    <p className="text-slate-500 max-w-md">{t('landing.features.ai.desc')}</p>
                  </div>
                  
                  {/* Interactive Mockup */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 max-w-lg mt-6 transform group-hover:-translate-y-2 transition duration-500">
                    <div className="flex gap-3 mb-3">
                       <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0"><Sparkles className="w-4 h-4 text-primary"/></div>
                       <div className="flex-1">
                          <div className="text-xs text-indigo-600 font-bold mb-1">{t('landing.features.ai.writing')}</div>
                          <div className="h-2 w-full bg-slate-200 rounded animate-pulse mb-1"></div>
                          <div className="h-2 w-2/3 bg-slate-200 rounded animate-pulse"></div>
                       </div>
                    </div>
                    <div className="flex gap-2 mt-2">
                       <span className="text-[10px] bg-white border border-slate-200 px-2 py-1 rounded-md text-slate-500">{t('landing.features.ai.tone')}</span>
                       <span className="text-[10px] bg-white border border-slate-200 px-2 py-1 rounded-md text-slate-500">{t('landing.features.ai.format')}</span>
                    </div>
                  </div>
               </div>
            </div>

            {/* Feature 2: Targeting */}
            <div className="bg-slate-900 rounded-[2rem] p-10 border border-slate-800 text-white relative overflow-hidden group hover:scale-[1.02] transition duration-500">
               <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/30 to-purple-900/30 opacity-0 group-hover:opacity-100 transition duration-500"></div>
               <div className="relative z-10 h-full flex flex-col">
                  <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6 border border-white/10">
                    <Target className="w-7 h-7 text-indigo-300" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{t('landing.features.targeting')}</h3>
                  <p className="text-slate-400 text-sm mb-8">{t('landing.features.targeting.desc')}</p>
                  
                  <div className="mt-auto flex flex-wrap gap-2">
                    {['📍 Paris (75)', '📍 Lyon (69)', '📍 Bordeaux (33)'].map(city => (
                      <span key={city} className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-medium border border-white/10 flex items-center gap-1 backdrop-blur-sm">
                        {city}
                      </span>
                    ))}
                  </div>
               </div>
            </div>

            {/* Feature 3: Analytics */}
            <div className="bg-white rounded-[2rem] p-10 border border-slate-200 relative overflow-hidden group hover:border-indigo-200 transition duration-500">
               <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center mb-6">
                  <BarChart3 className="w-7 h-7 text-green-600" />
               </div>
               <h3 className="text-xl font-bold text-slate-900 mb-3">{t('landing.features.analytics')}</h3>
               <p className="text-slate-500 text-sm mb-6">{t('landing.features.analytics.desc')}</p>
               
               <div className="absolute bottom-0 left-0 right-0 h-32 px-10 flex items-end gap-3 opacity-50 group-hover:opacity-100 transition duration-500">
                  {[40, 70, 45, 90, 65, 85].map((h, i) => (
                    <div key={i} style={{height: `${h}%`}} className={`flex-1 rounded-t-lg ${i === 3 ? 'bg-indigo-500' : 'bg-slate-100 group-hover:bg-slate-200'} transition-all duration-500`}></div>
                  ))}
               </div>
            </div>

            {/* Feature 4: Security */}
            <div className="md:col-span-2 bg-gradient-to-r from-slate-50 to-white rounded-[2rem] p-10 border border-slate-200 flex flex-col md:flex-row items-center gap-12 group">
               <div className="flex-1">
                  <div className="w-14 h-14 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center mb-6">
                    <ShieldCheck className="w-7 h-7 text-indigo-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3">{t('landing.features.security')}</h3>
                  <p className="text-slate-500">{t('landing.features.security.desc')}</p>
               </div>
               <div className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 -rotate-2 group-hover:rotate-0 transition duration-500 scale-95 group-hover:scale-100">
                  <div className="flex items-center gap-4 mb-4">
                     <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                        <CheckCircle className="w-6 h-6 text-green-600" />
                     </div>
                     <div>
                        <div className="font-bold text-slate-900">{t('landing.security.active_title')}</div>
                        <div className="text-xs text-slate-500">{t('landing.security.active_subtitle')}</div>
                     </div>
                  </div>
                  <div className="space-y-3">
                     <div className="flex justify-between text-sm text-slate-600 w-64 border-b border-slate-50 pb-2"><span>{t('landing.security.encryption')}</span> <span className="font-bold text-slate-900">AES-256</span></div>
                     <div className="flex justify-between text-sm text-slate-600 w-64"><span>{t('landing.security.compliance')}</span> <span className="font-bold text-indigo-600">{t('landing.security.compliance_value')}</span></div>
                  </div>
               </div>
            </div>

          </div>
        </div>
      </section>

      {/* --- METRICS / BIG NUMBERS --- */}
      <section className="py-20 bg-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-6">
              <div className="text-center mb-12">
                  <h2 className="text-3xl font-extrabold mb-4">{t('landing.stats.title')}</h2>
              </div>
              <div className="grid md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-800">
                  <div className="p-4">
                      <div className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400 mb-2">42%</div>
                      <div className="text-slate-400 font-medium">{t('landing.stats.1')}</div>
                  </div>
                  <div className="p-4">
                      <div className="text-5xl font-extrabold text-white mb-2">+150k</div>
                      <div className="text-slate-400 font-medium">{t('landing.stats.2')}</div>
                  </div>
                  <div className="p-4">
                      <div className="text-5xl font-extrabold text-white mb-2">12k</div>
                      <div className="text-slate-400 font-medium">{t('landing.stats.3')}</div>
                  </div>
              </div>
          </div>
      </section>

      {/* --- CTA SECTION --- */}
      <section className="py-24 bg-white relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
              <div className="inline-flex items-center justify-center p-3 bg-indigo-50 rounded-full mb-8">
                  <Star className="w-6 h-6 text-indigo-500 fill-indigo-500" />
              </div>
              <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight">{t('landing.cta.title')}</h2>
              <p className="text-xl text-slate-500 mb-10">{t('landing.cta.subtitle')}</p>
              
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <button onClick={() => navigate('/login')} className="px-10 py-5 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-slate-800 transition shadow-2xl hover:shadow-slate-900/20 transform hover:-translate-y-1">
                    {t('nav.start')}
                </button>
                <button className="px-10 py-5 bg-white text-slate-900 border border-slate-200 rounded-2xl font-bold text-lg hover:bg-slate-50 transition">
                    {t('landing.cta.contact')}
                </button>
              </div>
          </div>
          
          {/* Background decoration */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-50/50 rounded-full blur-3xl -z-10"></div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-white text-slate-500 py-12 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8 mb-12">
           <div className="col-span-1 md:col-span-2">
           <div className="flex items-center gap-2 font-extrabold text-xl text-slate-900 mb-4">
             <Send className="text-primary w-6 h-6" />
             <span>{t('app.name')}</span>
           </div>
           <p className="max-w-xs text-sm">{t('landing.footer.tagline')}</p>
          </div>
          <div>
              <h4 className="font-bold text-slate-900 mb-4">{t('landing.footer.product')}</h4>
              <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-primary">{t('landing.footer.features')}</a></li>
                  <li><a href="#" className="hover:text-primary">{t('landing.footer.pricing')}</a></li>
                  <li><a href="#" className="hover:text-primary">{t('landing.footer.testimonials')}</a></li>
              </ul>
          </div>
          <div>
              <h4 className="font-bold text-slate-900 mb-4">{t('landing.footer.legal')}</h4>
              <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-primary">{t('landing.footer.legal_mentions')}</a></li>
                  <li><a href="#" className="hover:text-primary">{t('landing.footer.privacy')}</a></li>
                  <li><a href="#" className="hover:text-primary">{t('landing.footer.terms')}</a></li>
              </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center text-xs">
           <p>{t('landing.footer.copyright')}</p>
           <div className="flex gap-4 mt-4 md:mt-0">
              <span>{t('landing.footer.made_with')}</span>
           </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
