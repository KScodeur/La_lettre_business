import React from 'react';
import { Navigate } from 'react-router-dom';
import Layout from './Layout';
import { User, UserRole } from '../types';

interface ProtectedAdminRouteProps {
  user: User | null;
  children: React.ReactNode;
  onLogout: () => Promise<void>;
}

const ProtectedAdminRoute = ({ user, children, onLogout }: ProtectedAdminRouteProps) => {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== UserRole.ADMIN) {
    return <Navigate to="/unauthorized" replace />;
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      {children}
    </Layout>
  );
};

export default ProtectedAdminRoute;
