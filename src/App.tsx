import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider, useNotification } from './context/NotificationContext';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Categories from './pages/Categories';
import Objectives from './pages/Objectives';
import Users from './pages/Users';
import Settings from './pages/Settings';
import VerifyEmail from './pages/VerifyEmail';
import NotFound from './pages/NotFound';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { hasPermission } from './types';

function ProtectedRoute({ children, permission }: { children: ReactNode; permission?: string }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (permission && user && !hasPermission(user.role, permission)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function Notifications() {
  const { notifications, removeNotification } = useNotification();

  return (
    <div className="fixed bottom-4 right-4 z-[100] space-y-2 max-w-sm">
      <AnimatePresence>
        {notifications.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.95 }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border backdrop-blur-sm ${
              n.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
              n.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
              n.type === 'warning' ? 'bg-orange-50 border-orange-200 text-orange-800' :
              'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
              n.type === 'success' ? 'bg-emerald-500' :
              n.type === 'error' ? 'bg-red-500' :
              n.type === 'warning' ? 'bg-orange-500' : 'bg-blue-500'
            }`} />
            <p className="text-sm flex-1">{n.message}</p>
            <button onClick={() => removeNotification(n.id)} className="flex-shrink-0 opacity-60 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/upload" element={
          <ProtectedRoute permission="upload_files"><Upload /></ProtectedRoute>
        } />
        <Route path="/categories" element={
          <ProtectedRoute permission="manage_categories"><Categories /></ProtectedRoute>
        } />
        <Route path="/objectives" element={
          <ProtectedRoute permission="manage_objectives"><Objectives /></ProtectedRoute>
        } />
        <Route path="/users" element={
          <ProtectedRoute permission="manage_users"><Users /></ProtectedRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute permission="manage_settings"><Settings /></ProtectedRoute>
        } />
      </Route>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <HashRouter>
          <AppRoutes />
          <Notifications />
        </HashRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}
