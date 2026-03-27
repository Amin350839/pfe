import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { User } from '../types';
import api from '../utils/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Charger la session au démarrage
  useEffect(() => {
    const loadSession = async () => {
      try {
        const savedToken = localStorage.getItem('token');
        const savedUser = localStorage.getItem('salespulse_user');
        
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
          
          // Vérifier que le token est toujours valide
          try {
            const response = await api.getMe();
            if (response.user) {
              setUser(response.user);
              localStorage.setItem('salespulse_user', JSON.stringify(response.user));
            }
          } catch (error) {
            // Token invalide, déconnexion silencieuse
            console.warn('Token invalide, déconnexion automatique');
            localStorage.removeItem('token');
            localStorage.removeItem('salespulse_user');
            setToken(null);
            setUser(null);
          }
        }
      } catch (error) {
        console.error('Erreur lors du chargement de la session:', error);
      } finally {
        setLoading(false);
      }
    };
    
    loadSession();
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<void> => {
    try {
      const response = await api.login(username, password);
      
      if (response.token) {
        localStorage.setItem('token', response.token);
        setToken(response.token);
      }
      
      if (response.user) {
        localStorage.setItem('salespulse_user', JSON.stringify(response.user));
        setUser(response.user);
      }
    } catch (error: any) {
      throw new Error(error.message || 'Erreur lors de la connexion');
    }
  }, []);

  const register = useCallback(async (username: string, email: string, password: string): Promise<void> => {
    try {
      const response = await api.register(username, email, password);
      
      if (response.token) {
        localStorage.setItem('token', response.token);
        setToken(response.token);
      }
      
      if (response.user) {
        localStorage.setItem('salespulse_user', JSON.stringify(response.user));
        setUser(response.user);
      }
    } catch (error: any) {
      throw new Error(error.message || 'Erreur lors de la création du compte');
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('salespulse_user');
    localStorage.removeItem('token');
  }, []);

  const refreshUser = useCallback(async (): Promise<void> => {
    if (!token) return;
    
    try {
      const response = await api.getMe();
      if (response.user) {
        setUser(response.user);
        localStorage.setItem('salespulse_user', JSON.stringify(response.user));
      }
    } catch (error) {
      console.error('Erreur lors du rafraîchissement utilisateur:', error);
      // Si le token est invalide, déconnecter
      if (error instanceof Error && error.message.includes('401')) {
        logout();
      }
    }
  }, [token, logout]);

  const value = {
    user,
    token,
    isAuthenticated: !!user && !!token,
    login,
    register,
    logout,
    refreshUser,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white text-lg font-medium">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}