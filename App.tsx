import React, { Suspense, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { User } from './types';
import { LanguageProvider } from './contexts/LanguageContext';
import { apiService } from './services/apiService';
import ErrorBoundary from './components/ErrorBoundary';
import { useSessionStore } from './store/sessionStore';

const Landing = React.lazy(() => import('./pages/Landing'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const CreateAd = React.lazy(() => import('./pages/CreateAd'));
const Pricing = React.lazy(() => import('./pages/Pricing'));
const Login = React.lazy(() => import('./pages/Login'));
const Admin = React.lazy(() => import('./pages/Admin'));
const Upsell = React.lazy(() => import('./pages/Upsell'));
const Settings = React.lazy(() => import('./pages/Settings'));

interface ProtectedRouteProps {
  user: User | null;
  children: React.ReactNode;
  onLogout: () => void;
}

const ProtectedRoute = ({ user, children, onLogout }: ProtectedRouteProps) => {
  if (!user) return <Navigate to="/login" replace />;
  return <Layout user={user} onLogout={onLogout}>{children}</Layout>;
};

const App = () => {
  const user = useSessionStore((state) => state.user);
  const setUser = useSessionStore((state) => state.setUser);

  const handleLogout = () => setUser(null);

  useEffect(() => {
    const loadSession = async () => {
      try {
        const me = await apiService.users.getMe();
        setUser(me);
      } catch {
        setUser(null);
      }
    };
    loadSession();
  }, []);

  return (
    <LanguageProvider>
      <ErrorBoundary>
        <Router>
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Chargement...</div>}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login onLogin={setUser} />} />
              
              <Route path="/dashboard" element={
                <ProtectedRoute user={user} onLogout={handleLogout}>
                  <Dashboard user={user} />
                </ProtectedRoute>
              } />
              
              <Route path="/ads" element={
                <ProtectedRoute user={user} onLogout={handleLogout}>
                  <Dashboard user={user} />
                </ProtectedRoute>
              } />

              <Route path="/stats" element={
                <ProtectedRoute user={user} onLogout={handleLogout}>
                  <Dashboard user={user} />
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
              <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
              <Route path="/admin/:tab" element={
                <ProtectedRoute user={user} onLogout={handleLogout}>
                  <Admin />
                </ProtectedRoute>
              } />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Router>
      </ErrorBoundary>
    </LanguageProvider>
  );
};

export default App;
