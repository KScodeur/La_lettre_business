
import React, { useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { apiService } from '../services/apiService';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageSelector from '../components/LanguageSelector';

interface LoginProps {
  onLogin: (user: any) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await apiService.auth.login(email, password);
      onLogin(user);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="absolute top-4 right-4">
          <LanguageSelector />
      </div>
      <div className="mb-8 flex items-center gap-2 font-extrabold text-2xl text-slate-900">
         <Send className="text-primary w-8 h-8" />
         <span>{t('app.name')}</span>
      </div>
      
      <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 w-full max-w-md">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">{t('login.welcome')}</h2>
        <p className="text-slate-500 mb-8">{t('login.subtitle')}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.email')}</label>
            <input 
              type="email" 
              required
              className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              placeholder="nom@entreprise.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.password')}</label>
            <input 
              type="password" 
              className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 bg-primary text-white rounded-lg font-bold hover:bg-primary-hover transition flex justify-center items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {t('login.btn')}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-center text-sm text-slate-500">
          {t('login.no_account')} <button className="text-primary font-bold hover:underline">{t('login.create')}</button>
        </div>
      </div>
      
      <div className="mt-8 text-center text-xs text-slate-400">
        <p>Astuce Démo : Entrez n'importe quel email.</p>
        <p>Utilisez "admin@demo.com" pour voir le rôle Admin.</p>
      </div>
    </div>
  );
};

export default Login;
