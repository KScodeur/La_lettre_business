import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, ShieldX } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const Unauthorized = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldX className="w-8 h-8 text-red-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">{t('unauthorized.title')}</h1>
        <p className="text-slate-500 mb-6">
          {t('unauthorized.message')}
        </p>
        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-bold hover:bg-slate-200 transition flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('unauthorized.back')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary-hover transition flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            {t('unauthorized.home')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
