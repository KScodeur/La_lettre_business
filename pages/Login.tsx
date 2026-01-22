
import React, { useEffect, useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { apiService } from '../services/apiService';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageSelector from '../components/LanguageSelector';
import { useSessionStore } from '../store/sessionStore';
import { User, UserRole } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const user = useSessionStore((state) => state.user);
  const [isRegister, setIsRegister] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    if (user) {
      navigate(user.role === UserRole.ADMIN ? '/admin/overview' : '/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      if (resetMode) {
        if (!resetToken || !resetPassword) {
          setError(t('login.reset_missing'));
          return;
        }
        await apiService.auth.resetPassword(resetToken, resetPassword);
        setInfo(t('login.reset_success'));
        setResetMode(false);
        setResetPassword('');
        setResetToken('');
      } else {
        const user = isRegister
          ? await apiService.auth.register(email, password, name)
          : await apiService.auth.login(email, password);
        onLogin(user);
        navigate(user.role === UserRole.ADMIN ? '/admin/overview' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async () => {
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const data = await apiService.auth.requestReset(email);
      if (data.token) {
        setResetToken(data.token);
      }
      setInfo(t('login.reset_sent'));
      setResetMode(true);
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
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          {resetMode
            ? t('login.reset_title')
            : isRegister
              ? t('login.register_title')
              : t('login.welcome')}
        </h2>
        <p className="text-slate-500 mb-8">
          {resetMode
            ? t('login.reset_subtitle')
            : isRegister
              ? t('login.register_subtitle')
              : t('login.subtitle')}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.name')}</label>
              <input
                type="text"
                required
                className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                placeholder="Entreprise Martin"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}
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
          {!resetMode && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.password')}</label>
              <input 
                type="password" 
                required
                className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
          {resetMode && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.reset_token')}</label>
                <input
                  type="text"
                  required
                  className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.reset_new_password')}</label>
                <input
                  type="password"
                  required
                  className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  placeholder="••••••••"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                />
              </div>
            </>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          {info && <p className="text-sm text-green-600">{info}</p>}
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 bg-primary text-white rounded-lg font-bold hover:bg-primary-hover transition flex justify-center items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {resetMode ? t('login.reset_btn') : isRegister ? t('login.register_btn') : t('login.btn')}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-center text-sm text-slate-500 space-y-2">
          {!resetMode && (
            <>
              <button
                type="button"
                onClick={handleRequestReset}
                className="text-slate-500 hover:text-slate-700"
              >
                {t('login.forgot')}
              </button>
              <div>
                {isRegister ? t('login.have_account') : t('login.no_account')}{' '}
                <button
                  type="button"
                  onClick={() => setIsRegister(!isRegister)}
                  className="text-primary font-bold hover:underline"
                >
                  {isRegister ? t('login.switch_login') : t('login.create')}
                </button>
              </div>
            </>
          )}
          {resetMode && (
            <button
              type="button"
              onClick={() => setResetMode(false)}
              className="text-primary font-bold hover:underline"
            >
              {t('login.back_login')}
            </button>
          )}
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
