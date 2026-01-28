import React, { Suspense, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import { User, UserRole } from './types';
import { LanguageProvider } from './contexts/LanguageContext';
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
  onLogout: () => void;
}

const ProtectedRoute = ({ user, children, onLogout }: ProtectedRouteProps) => {
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === UserRole.ADMIN) return <Navigate to="/admin/overview" replace />;
  return <Layout user={user} onLogout={onLogout}>{children}</Layout>;
};

const App = () => {
  const user = useSessionStore((state) => state.user);
  const setUser = useSessionStore((state) => state.setUser);
  const [isLoading, setIsLoading] = useState(true);

  const handleLogout = () => setUser(null);

  useEffect(() => {
    const loadSession = async () => {
      try {
        const me = await apiService.users.getMe();
        setUser(me);
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    loadSession();
  }, []);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Chargement...</div>;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ConfirmProvider>
          <ErrorBoundary>
            <Router>
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Chargement...</div>}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login onLogin={setUser} />} />
                <Route path="/unauthorized" element={<Unauthorized />} />

                <Route path="/dashboard" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <Dashboard user={user} />
                  </ProtectedRoute>
                } />

                <Route path="/ads" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <Ads user={user} />
                  </ProtectedRoute>
                } />

                <Route path="/stats" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <Stats />
                  </ProtectedRoute>
                } />

                <Route path="/create" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <CreateAd user={user} onUpdateUser={setUser} />
                  </ProtectedRoute>
                } />

                <Route path="/upsell" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <Upsell />
                  </ProtectedRoute>
                } />

                <Route path="/pricing" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <Pricing user={user} onUpdateUser={setUser} />
                  </ProtectedRoute>
                } />

                <Route path="/billing" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <Settings user={user} onUpdateUser={setUser} initialTab="billing" />
                  </ProtectedRoute>
                } />

                <Route path="/settings" element={
                  <ProtectedRoute user={user} onLogout={handleLogout}>
                    <Settings user={user} onUpdateUser={setUser} />
                  </ProtectedRoute>
                } />

                {/* Admin Routes */}
                <Route path="/admin" element={
                  <ProtectedAdminRoute user={user} onLogout={handleLogout}>
                    <Navigate to="/admin/overview" replace />
                  </ProtectedAdminRoute>
                } />
                <Route path="/admin/:tab" element={
                  <ProtectedAdminRoute user={user} onLogout={handleLogout}>
                    <Admin />
                  </ProtectedAdminRoute>
                } />

                <Route path="/admin/create-affiliate" element={
                  <ProtectedAdminRoute user={user} onLogout={handleLogout}>
                    <CreateAffiliate />
                  </ProtectedAdminRoute>
                } />

                <Route
                  path="*"
                  element={
                    !user
                      ? <Navigate to="/" replace />
                      : <Navigate to={user.role === UserRole.ADMIN ? '/admin/overview' : '/dashboard'} replace />
                  }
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
    </QueryClientProvider>
  );
};

export default App;
