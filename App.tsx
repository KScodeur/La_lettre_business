import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import { User, UserRole } from './types';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ConfirmProvider } from './components/ConfirmDialog';
import { apiService } from './services/apiService';
import ErrorBoundary from './components/ErrorBoundary';
import { useSessionStore } from './store/sessionStore';
import ProtectedAdminRoute from './components/ProtectedAdminRoute';

// Créer un client React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

const Landing = React.lazy(() => import('./pages/Landing'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Ads = React.lazy(() => import('./pages/Ads'));
const AdDetail = React.lazy(() => import('./pages/AdDetail'));
const Stats = React.lazy(() => import('./pages/Stats'));
const CreateAd = React.lazy(() => import('./pages/CreateAd'));
const Pricing = React.lazy(() => import('./pages/Pricing'));
const Login = React.lazy(() => import('./pages/Login'));
const Admin = React.lazy(() => import('./pages/Admin'));
const CreateAffiliate = React.lazy(() => import('./pages/CreateAffiliate'));
const Upsell = React.lazy(() => import('./pages/Upsell'));
const Settings = React.lazy(() => import('./pages/Settings'));
const Unauthorized = React.lazy(() => import('./pages/Unauthorized'));

interface ProtectedRouteProps {
  user: User | null;
  children: React.ReactNode;
  onLogout: () => Promise<void>;
}

const ProtectedRoute = ({ user, children, onLogout }: ProtectedRouteProps) => {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const allowAdminUserView = queryParams.get('asUser') === '1';

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === UserRole.ADMIN && !allowAdminUserView) {
    return <Navigate to="/admin/overview" replace />;
  }

  const showAdminBanner = user.role === UserRole.ADMIN && allowAdminUserView;

  return (
    <Layout user={user} onLogout={onLogout}>
      {showAdminBanner && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Vous naviguez en tant qu'administrateur dans l'espace utilisateur. Les actions sont consignées.
        </div>
      )}
      {children}
    </Layout>
  );
};

const wrapWithErrorBoundary = (key: string, element: React.ReactElement) => (
  <ErrorBoundary key={key}>{element}</ErrorBoundary>
);

const EXPLICIT_LOGOUT_KEY = 'llb-explicit-logout';

const App = () => {
  const user = useSessionStore((state) => state.user);
  const setUser = useSessionStore((state) => state.setUser);
  const [isLoading, setIsLoading] = useState(true);

  const handleLogout = useCallback(async () => {
    try {
      await apiService.auth.logout();
    } catch {
      // Continue avec le logout local même si l'API échoue
    }
    // Marquer la déconnexion explicite pour éviter les refresh inutiles
    sessionStorage.setItem(EXPLICIT_LOGOUT_KEY, 'true');
    sessionStorage.removeItem('llb-session');
    setUser(null);
  }, [setUser]);

  const handleLogin = useCallback((user: User) => {
    // Nettoyer le flag de déconnexion explicite lors d'une nouvelle connexion
    sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
    setUser(user);
  }, [setUser]);

  const initialLoadRef = useRef(true);

  const wrapUserRoute = (key: string, element: React.ReactElement) =>
    wrapWithErrorBoundary(
      `user-${key}`,
      <ProtectedRoute user={user} onLogout={handleLogout}>
        {element}
      </ProtectedRoute>,
    );

  const wrapAdminRoute = (key: string, element: React.ReactElement) =>
    wrapWithErrorBoundary(
      `admin-${key}`,
      <ProtectedAdminRoute user={user} onLogout={handleLogout}>
        {element}
      </ProtectedAdminRoute>,
    );

  const refreshSession = useCallback(async () => {
    // Ne pas tenter de refresh si l'utilisateur s'est déconnecté explicitement
    if (typeof window !== 'undefined' && sessionStorage.getItem(EXPLICIT_LOGOUT_KEY) === 'true') {
      if (initialLoadRef.current) {
        setIsLoading(false);
        initialLoadRef.current = false;
      }
      return;
    }

    try {
      const me = await apiService.users.getMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      if (initialLoadRef.current) {
        setIsLoading(false);
        initialLoadRef.current = false;
      }
    }
  }, [setUser]);

  useEffect(() => {
    refreshSession();

    if (typeof window === 'undefined') return;

    const intervalId = window.setInterval(refreshSession, 5 * 60 * 1000);
    const handleFocus = () => refreshSession();

    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshSession]);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Chargement...</div>;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <ConfirmProvider>
          <ErrorBoundary>
            <Router>
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Chargement...</div>}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login onLogin={handleLogin} />} />
                <Route path="/unauthorized" element={<Unauthorized />} />

                <Route
                  path="/dashboard"
                  element={wrapUserRoute('dashboard', <Dashboard user={user} />)}
                />

                <Route
                  path="/ads"
                  element={wrapUserRoute('ads', <Ads user={user} />)}
                />

                <Route
                  path="/ads/:id"
                  element={wrapUserRoute('ads-detail', <AdDetail />)}
                />

                <Route
                  path="/stats"
                  element={wrapUserRoute('stats', <Stats />)}
                />

                <Route
                  path="/create"
                  element={wrapUserRoute('create', <CreateAd user={user} onUpdateUser={setUser} />)}
                />

                <Route
                  path="/upsell"
                  element={wrapUserRoute('upsell', <Upsell />)}
                />

                <Route
                  path="/pricing"
                  element={wrapUserRoute('pricing', <Pricing user={user} onUpdateUser={setUser} />)}
                />

                <Route
                  path="/billing"
                  element={wrapUserRoute('billing', (
                    <Settings user={user} onUpdateUser={setUser} initialTab="billing" />
                  ))}
                />

                <Route
                  path="/settings"
                  element={wrapUserRoute('settings', <Settings user={user} onUpdateUser={setUser} />)}
                />

                {/* Admin Routes */}
                <Route
                  path="/admin"
                  element={wrapAdminRoute('admin-root', <Navigate to="/admin/overview" replace />)}
                />
                <Route
                  path="/admin/:tab"
                  element={wrapAdminRoute('admin-tab', <Admin />)}
                />

                <Route
                  path="/admin/create-affiliate"
                  element={wrapAdminRoute('admin-create-affiliate', <CreateAffiliate />)}
                />

                <Route
                  path="*"
                  element={wrapWithErrorBoundary(
                    "wildcard",
                    !user
                      ? <Navigate to="/" replace />
                      : <Navigate to={user.role === UserRole.ADMIN ? '/admin/overview' : '/dashboard'} replace />,
                  )}
                />
              </Routes>
            </Suspense>
          </Router>
          <Toaster
            position="top-right"
            reverseOrder={false}
            toastOptions={{
              duration: 4000,
              style: {
                maxWidth: '500px',
                padding: '16px',
                fontSize: '14px',
                borderRadius: '8px',
              },
              success: {
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </ErrorBoundary>
      </ConfirmProvider>
    </LanguageProvider>
    </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
