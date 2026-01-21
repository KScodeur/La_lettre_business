import React, { useState } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import CreateAd from './pages/CreateAd';
import Pricing from './pages/Pricing';
import Login from './pages/Login';
import Admin from './pages/Admin';
import Upsell from './pages/Upsell';
import Settings from './pages/Settings';
import { User } from './types';
import { LanguageProvider } from './contexts/LanguageContext';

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
  const [user, setUser] = useState<User | null>(null);

  const handleLogout = () => setUser(null);

  return (
    <LanguageProvider>
      <Router>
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
      </Router>
    </LanguageProvider>
  );
};

export default App;