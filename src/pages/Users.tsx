import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {Edit3, Trash2, X, Check, Shield, ToggleLeft, ToggleRight, UserCheck, Loader } from 'lucide-react';
import type { User, UserRole } from '../types';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const roleLabels: Record<UserRole, string> = { admin: 'Administrateur', manager: 'Manager', viewer: 'Lecteur' };
const roleColors: Record<UserRole, string> = {
  admin: 'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  viewer: 'bg-gray-100 text-gray-700',
};

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('viewer');
  const { addNotification } = useNotification();
  const { user: currentUser } = useAuth();

  // Fetch users from API
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const data = await api.getUsers();
        setUsers(Array.isArray(data) ? data : data.users || []);
      } catch (err: any) {
        addNotification('error', 'Erreur lors du chargement des utilisateurs');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const openEdit = (u: User) => {
    setEditing(u);
    setFormName(u.username); setFormEmail(u.email); setFormRole(u.role);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formEmail.trim()) return;
    try {
      if (editing) {
        await api.updateUser(editing.id, { username: formName, email: formEmail, role: formRole });
        setUsers(users.map(u => u.id === editing.id ? { ...u, username: formName, email: formEmail, role: formRole } : u));
        addNotification('success', `Utilisateur "${formName}" mis à jour`);
      } else {
        // For new users via admin panel, create with password
        const response = await api.createUser({ username: formName, email: formEmail, role: formRole, passwordHash: 'DefaultPass123!' });
        setUsers([...users, response]);
        addNotification('success', `Utilisateur "${formName}" créé`);
      }
      setShowModal(false);
    } catch (err: any) {
      addNotification('error', err.message || 'Erreur lors de la sauvegarde');
    }
  };

  const handleDelete = async (u: User) => {
    if (u.id === currentUser?.id) {
      addNotification('error', 'Vous ne pouvez pas supprimer votre propre compte');
      return;
    }
    if (confirm(`Supprimer l'utilisateur "${u.username}" ?`)) {
      try {
        await api.deleteUser(u.id);
        setUsers(users.filter(user => user.id !== u.id));
        addNotification('success', 'Utilisateur supprimé');
      } catch (err: any) {
        addNotification('error', err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleToggle = async (u: User) => {
    if (u.id === currentUser?.id) {
      addNotification('error', 'Vous ne pouvez pas désactiver votre propre compte');
      return;
    }
    try {
      const updatedUser = await api.toggleUserActive(u.id);
      setUsers(users.map(user => user.id === u.id ? updatedUser : user));
      addNotification('info', `Compte ${updatedUser.isActive ? 'activé' : 'désactivé'}`);
    } catch (err: any) {
      addNotification('error', err.message || 'Erreur lors de la mise à jour');
    }
  };

  return (
    <div className="min-h-full bg-gray-50/50">
      <div className="bg-white border-b border-gray-200">
        <div className="px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Utilisateurs</h1>
              <p className="text-sm text-gray-500 mt-0.5">Gérez les comptes et les rôles</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        )}

        {!loading && (
          <>
            {/* Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <p className="text-xs text-gray-500 mb-1">Total</p>
                <p className="text-2xl font-bold text-gray-900">{users.length}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <p className="text-xs text-gray-500 mb-1">Actifs</p>
                <p className="text-2xl font-bold text-emerald-600">{users.filter(u => u.isActive).length}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <p className="text-xs text-gray-500 mb-1">Admins</p>
                <p className="text-2xl font-bold text-purple-600">{users.filter(u => u.role === 'admin').length}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <p className="text-xs text-gray-500 mb-1">Managers</p>
                <p className="text-2xl font-bold text-blue-600">{users.filter(u => u.role === 'manager').length}</p>
              </div>
            </div>

            {/* Users Table */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Utilisateur</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Email</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Rôle</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Statut</th>
                      <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map((u, idx) => (
                      <motion.tr key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        transition={{ delay: idx * 0.05 }} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-full flex items-center justify-center">
                              <span className="text-white text-sm font-bold">{u.username.charAt(0).toUpperCase()}</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-800">{u.username}</p>
                              {u.id === currentUser?.id && (
                                <span className="text-[10px] text-blue-600 font-medium">(vous)</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{u.email}</td>
                        <td className="px-6 py-4">
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${roleColors[u.role]}`}>
                            <Shield className="w-3 h-3 inline mr-1" />{roleLabels[u.role]}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button onClick={() => handleToggle(u)} className="flex items-center gap-1.5">
                            {u.isActive ? (
                              <><ToggleRight className="w-6 h-6 text-emerald-500" />
                                <span className="text-xs text-emerald-600 font-medium">Actif</span></>
                            ) : (
                              <><ToggleLeft className="w-6 h-6 text-gray-400" />
                                <span className="text-xs text-gray-500 font-medium">Inactif</span></>
                            )}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => openEdit(u)}
                              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(u)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>

            {/* Role Permissions Matrix */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-6">
              <div className="flex items-center gap-2 mb-4">
                <UserCheck className="w-5 h-5 text-gray-700" />
                <h3 className="text-lg font-semibold text-gray-800">Matrice des Permissions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Permission</th>
                      <th className="text-center px-4 py-2 text-xs font-semibold text-purple-600">Admin</th>
                      <th className="text-center px-4 py-2 text-xs font-semibold text-blue-600">Manager</th>
                      <th className="text-center px-4 py-2 text-xs font-semibold text-gray-600">Viewer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {[
                      ['Voir Dashboard', true, true, true],
                      ['Uploader des fichiers', true, true, false],
                      ['Définir les objectifs', true, true, false],
                      ['Gérer les catégories', true, false, false],
                      ['Gérer les utilisateurs', true, false, false],
                      ['Voir toutes les données', true, true, true],
                    ].map(([label, admin, manager, viewer], i) => (
                      <tr key={i}>
                        <td className="px-4 py-2.5 text-gray-700">{label as string}</td>
                        <td className="px-4 py-2.5 text-center">{admin ? '✅' : '❌'}</td>
                        <td className="px-4 py-2.5 text-center">{manager ? '✅' : '❌'}</td>
                        <td className="px-4 py-2.5 text-center">{viewer ? '✅' : '❌'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-gray-900">{editing ? 'Modifier' : 'Nouvel'} Utilisateur</h3>
                <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom d'utilisateur</label>
                  <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                  <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Rôle</label>
                  <select value={formRole} onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="admin">Administrateur</option>
                    <option value="manager">Manager</option>
                    <option value="viewer">Lecteur</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors">
                  Annuler
                </button>
                <button onClick={handleSave} disabled={!formName.trim() || !formEmail.trim()}
                  className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" /> {editing ? 'Sauvegarder' : 'Créer'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
