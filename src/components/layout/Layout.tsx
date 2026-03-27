import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  UploadCloud,
  FolderOpen,
  Target,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  User,
  Users,
  ChevronDown,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

const menuItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'viewer'] },
  { path: '/upload', label: 'Upload', icon: UploadCloud, roles: ['admin', 'manager'] },
  { path: '/categories', label: 'Catégories', icon: FolderOpen, roles: ['admin'] },
  { path: '/objectives', label: 'Objectifs', icon: Target, roles: ['admin', 'manager'] },
  { path: '/users', label: 'Utilisateurs', icon: Users, roles: ['admin'] },
  { path: '/settings', label: 'Paramètres', icon: Settings, roles: ['admin'] },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const { user, logout } = useAuth();
  const { notifications, removeNotification } = useNotification();
  const navigate = useNavigate();
  
  // Refs pour les menus déroulants
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  let closeTimeoutId: NodeJS.Timeout | null = null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredMenu = menuItems.filter((item) => item.roles.includes(user?.role || 'viewer'));

  // Gestion du menu utilisateur
  const toggleUserMenu = () => {
    setUserMenuOpen(!userMenuOpen);
    // Fermer l'autre menu si ouvert
    if (showNotifications) setShowNotifications(false);
  };

  const handleUserMenuEnter = () => {
    if (closeTimeoutId) clearTimeout(closeTimeoutId);
    setUserMenuOpen(true);
  };

  const handleUserMenuLeave = () => {
    closeTimeoutId = setTimeout(() => {
      setUserMenuOpen(false);
    }, 200);
  };

  // Gestion des notifications
  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
    // Fermer l'autre menu si ouvert
    if (userMenuOpen) setUserMenuOpen(false);
  };

  const handleNotificationsEnter = () => {
    if (closeTimeoutId) clearTimeout(closeTimeoutId);
    setShowNotifications(true);
  };

  const handleNotificationsLeave = () => {
    closeTimeoutId = setTimeout(() => {
      setShowNotifications(false);
    }, 200);
  };

  // Fermer les menus quand on clique ailleurs
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (closeTimeoutId) clearTimeout(closeTimeoutId);
    };
  }, []);

  const SidebarContent = () => (
    <>
      <div className="p-5 border-b border-blue-700/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg">
            <BarChart3 className="w-6 h-6 text-blue-900" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">SalesPulse</h1>
            <p className="text-[10px] text-blue-200 uppercase tracking-widest">Performance Tracker</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {filteredMenu.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-white/15 text-white shadow-lg shadow-blue-900/30 backdrop-blur-sm'
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-blue-700/50">
        <div className="flex items-center gap-3 px-4 py-2 mb-3">
          <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center ring-2 ring-blue-400/30">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.username}</p>
            <p className="text-xs text-blue-300 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-blue-100 hover:bg-white/10 rounded-xl transition-all text-sm"
        >
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 272, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="hidden lg:flex flex-col bg-gradient-to-b from-blue-900 via-blue-800 to-blue-900 overflow-hidden flex-shrink-0"
          >
            <SidebarContent />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-[272px] bg-gradient-to-b from-blue-900 via-blue-800 to-blue-900 z-50 flex flex-col"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 text-white/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 z-30 flex-shrink-0">
          <div className="flex items-center justify-between px-4 lg:px-6 py-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (window.innerWidth >= 1024) setSidebarOpen(!sidebarOpen);
                  else setMobileOpen(!mobileOpen);
                }}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <Menu className="w-5 h-5 text-gray-600" />
              </button>
              <div className="hidden sm:block">
                <h2 className="text-sm font-medium text-gray-500">Bienvenue,</h2>
                <p className="text-sm font-semibold text-gray-800">{user?.username}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Notifications */}
              <div 
                className="relative"
                ref={notificationsRef}
                onMouseEnter={handleNotificationsEnter}
                onMouseLeave={handleNotificationsLeave}
              >
                <button
                  onClick={toggleNotifications}
                  className="relative p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <Bell className="w-5 h-5 text-gray-600" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
                  )}
                </button>

                <AnimatePresence>
                  {showNotifications && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50"
                      onMouseEnter={handleNotificationsEnter}
                      onMouseLeave={handleNotificationsLeave}
                    >
                      <div className="p-4 border-b border-gray-100">
                        <h3 className="font-semibold text-gray-800">Notifications</h3>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="p-4 text-sm text-gray-500 text-center">Aucune notification</p>
                        ) : (
                          notifications.map((n) => (
                            <div key={n.id} className="p-3 border-b border-gray-50 hover:bg-gray-50 flex items-start gap-3">
                              <div
                                className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                                  n.type === 'success' ? 'bg-green-500' :
                                  n.type === 'error' ? 'bg-red-500' :
                                  n.type === 'warning' ? 'bg-orange-500' : 'bg-blue-500'
                                }`}
                              />
                              <p className="text-sm text-gray-700 flex-1">{n.message}</p>
                              <button onClick={() => removeNotification(n.id)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* User Menu */}
              <div 
                className="relative"
                ref={userMenuRef}
                onMouseEnter={handleUserMenuEnter}
                onMouseLeave={handleUserMenuLeave}
              >
                <button
                  onClick={toggleUserMenu}
                  className="flex items-center gap-2 pl-3 pr-2 py-1.5 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-bold">
                      {user?.username?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-xl border border-gray-200 z-50 py-1"
                      onMouseEnter={handleUserMenuEnter}
                      onMouseLeave={handleUserMenuLeave}
                    >
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-800">{user?.username}</p>
                        <p className="text-xs text-gray-500">{user?.email}</p>
                      </div>
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        Déconnexion
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}