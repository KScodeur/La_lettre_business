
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
  Star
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
            <a href="#features" className="hover:text-primary transition">Fonctionnalités</a>
            <a href="#demo" className="hover:text-primary transition">Démonstration</a>
            <a href="#pricing" className="hover:text-primary transition">Tarifs</a>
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
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-primary text-xs font-bold uppercase tracking-wide mb-8 animate-fade-in-up">
            <Sparkles className="w-3 h-3" />
            <span>V2: {t('landing.features.ai')}</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-6 max-w-4xl mx-auto">
            {t('landing.hero.title')}
          </h1>
          
          <p className="text-xl text-slate-500 mb-10 max-w-2xl mx-auto leading-relaxed">
            {t('landing.hero.subtitle')}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button onClick={() => navigate('/login')} className="w-full sm:w-auto px-8 py-4 bg-primary text-white rounded-xl font-bold hover:bg-primary-hover transition shadow-xl shadow-indigo-500/25 flex items-center justify-center gap-2 text-lg">
              {t('landing.hero.cta')}
              <ArrowRight className="w-5 h-5" />
            </button>
            <button className="w-full sm:w-auto px-8 py-4 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition flex items-center justify-center gap-2 text-lg">
              <Play className="w-5 h-5 fill-slate-700" />
              {t('landing.hero.demo')}
            </button>
          </div>

          {/* Abstract Dashboard Preview */}
          <div className="relative max-w-5xl mx-auto">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl blur opacity-20"></div>
            <div className="relative bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden aspect-[16/9] md:aspect-[21/9] flex items-center justify-center group">
               <div className="text-center">
                  <div className="w-24 h-24 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition duration-500">
                     <Play className="w-10 h-10 text-indigo-400 fill-indigo-400" />
                  </div>
               </div>
               {/* Decorative UI elements inside mockup */}
               <div className="absolute top-4 left-4 flex gap-2">
                 <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- SOCIAL PROOF --- */}
      <section className="py-10 border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-8">Trusted by</p>
          <div className="flex flex-wrap justify-center items-center gap-12 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
            {['Acme Corp', 'Global Tech', 'Nebula Inc.', 'Fox Hub', 'Circle AI'].map((logo, i) => (
              <div key={i} className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <div className="w-6 h-6 bg-slate-800 rounded-md"></div>
                {logo}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- BENTO GRID FEATURES --- */}
      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">{t('landing.features.title')}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[300px]">
            
            {/* Feature 1: AI Writer (Large) */}
            <div className="md:col-span-2 bg-slate-50 rounded-3xl p-8 border border-slate-100 relative overflow-hidden group hover:shadow-xl transition duration-500">
               <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition">
                  <Sparkles className="w-48 h-48 text-indigo-600" />
               </div>
               <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center mb-6">
                      <Zap className="w-6 h-6 text-amber-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">{t('landing.features.ai')}</h3>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 max-w-md mt-6 transform group-hover:-translate-y-2 transition duration-300">
                    <div className="flex gap-3 mb-2">
                       <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center"><Sparkles className="w-4 h-4 text-primary"/></div>
                       <div className="text-xs text-slate-400 py-2">Generative AI...</div>
                    </div>
                    <div className="space-y-2">
                       <div className="h-2 w-full bg-slate-100 rounded"></div>
                       <div className="h-2 w-3/4 bg-slate-100 rounded"></div>
                    </div>
                  </div>
               </div>
            </div>

            {/* Feature 2: Targeting */}
            <div className="bg-slate-900 rounded-3xl p-8 border border-slate-800 text-white relative overflow-hidden group">
               <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 to-purple-600/20"></div>
               <div className="relative z-10">
                  <div className="w-12 h-12 bg-white/10 backdrop-blur rounded-xl flex items-center justify-center mb-6">
                    <Target className="w-6 h-6 text-indigo-300" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">{t('landing.features.targeting')}</h3>
                  <div className="flex gap-2 flex-wrap mt-6">
                    {['Paris', 'Bordeaux', 'Lyon', 'Lille'].map(city => (
                      <span key={city} className="px-3 py-1 rounded-full bg-white/10 text-xs border border-white/10 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {city}
                      </span>
                    ))}
                  </div>
               </div>
            </div>

            {/* Feature 3: Analytics */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-indigo-100 transition">
               <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center mb-6">
                  <BarChart3 className="w-6 h-6 text-green-600" />
               </div>
               <h3 className="text-xl font-bold text-slate-900 mb-2">{t('landing.features.analytics')}</h3>
               <div className="mt-8 flex items-end gap-2 h-24">
                  {[40, 70, 45, 90, 65, 85].map((h, i) => (
                    <div key={i} style={{height: `${h}%`}} className={`flex-1 rounded-t-lg ${i === 3 ? 'bg-indigo-500' : 'bg-slate-100'} group-hover:scale-y-110 transition-transform origin-bottom duration-500`}></div>
                  ))}
               </div>
            </div>

            {/* Feature 4: Security */}
            <div className="md:col-span-2 bg-gradient-to-r from-indigo-50 to-white rounded-3xl p-8 border border-indigo-50 flex flex-col md:flex-row items-center gap-8">
               <div className="flex-1">
                  <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center mb-6">
                    <ShieldCheck className="w-6 h-6 text-indigo-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">{t('landing.features.security')}</h3>
               </div>
               <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100 -rotate-3 hover:rotate-0 transition duration-300">
                  <div className="flex items-center gap-4 mb-4">
                     <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                        <CheckCircle className="w-6 h-6 text-green-600" />
                     </div>
                     <div>
                        <div className="font-bold text-slate-900">Valid</div>
                        <div className="text-xs text-slate-500">12/10/2023</div>
                     </div>
                  </div>
                  <div className="space-y-2">
                     <div className="flex justify-between text-sm text-slate-600"><span>Enc.</span> <span className="font-bold">AES-256</span></div>
                  </div>
               </div>
            </div>

          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8 mb-8">
           <div className="col-span-1 md:col-span-1">
              <div className="flex items-center gap-2 font-extrabold text-xl text-white mb-4">
                <Send className="text-primary w-6 h-6" />
                <span>{t('app.name')}</span>
              </div>
           </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center text-xs">
           <p>&copy; 2024 Business Letter 2.0. All rights reserved.</p>
           <div className="flex gap-4 mt-4 md:mt-0">
              <span>Made with ❤️ in Paris</span>
           </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
