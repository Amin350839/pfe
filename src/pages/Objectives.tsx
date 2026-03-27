import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Edit3, Check, X, Plus, Trash2, ChevronLeft, ChevronRight, Calendar, ChevronDown, Loader } from 'lucide-react';
import { CategoryStore, ActivityStore, SubCategoryStore } from '../store';
import type { Objective, DailySale } from '../types';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function Objectives() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [displayYear, setDisplayYear] = useState(currentYear);
  const [displayMonth, setDisplayMonth] = useState(currentMonth);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(currentYear);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCatId, setNewCatId] = useState('');
  const [newTarget, setNewTarget] = useState(100);
  const [loading, setLoading] = useState(false);
  const [salesData, setSalesData] = useState<DailySale[]>([]);
  const [mongoObjectives, setMongoObjectives] = useState<Objective[]>([]);
  const [saving, setSaving] = useState(false);
  const { addNotification } = useNotification();
  const { user, token } = useAuth();

  const year = displayYear;
  const month = displayMonth;
  
  // Récupérer TOUTES les catégories
  const categories = useMemo(() => CategoryStore.getAll(), []);
  
  // Récupérer toutes les sous-catégories
  const allSubCategories = useMemo(() => SubCategoryStore.getAll(), []);

  // Charger les ventes depuis l'API MongoDB
  useEffect(() => {
    const loadSales = async () => {
      if (!token) return;
      setLoading(true);
      try {
        const sales = await api.getDailySales(year, month);
        setSalesData(sales);
      } catch (err) {
        console.error('Erreur chargement ventes:', err);
        const { DailySalesStore } = await import('../store');
        setSalesData(DailySalesStore.getByMonth(year, month));
      } finally {
        setLoading(false);
      }
    };
    loadSales();
  }, [year, month, token]);

  // Charger les objectifs depuis l'API MongoDB
  useEffect(() => {
    const loadObjectives = async () => {
      if (!token) return;
      try {
        const objectivesData = await api.getObjectives({ year, month, type: 'monthly' });
        setMongoObjectives(objectivesData);
      } catch (err) {
        console.error('Erreur chargement objectifs:', err);
        const { ObjectiveStore } = await import('../store');
        setMongoObjectives(ObjectiveStore.getMonthly(year, month));
      }
    };
    loadObjectives();
  }, [year, month, token]);

  // Fonction pour calculer le total vendu pour une catégorie
  const getTotalSoldForCategory = (categoryId: string): number => {
    const subcats = allSubCategories.filter((sc: any) => sc.categoryId === categoryId);
    const subcatIds = subcats.map((sc: any) => sc.id);
    
    let total = 0;
    for (const sale of salesData) {
      if (subcatIds.includes(sale.subCategoryId)) {
        total += sale.quantitySold;
      }
    }
    return total;
  };

  // Fonction pour obtenir l'objectif actuel d'une catégorie
  const getCurrentObjectiveForCategory = (categoryId: string): number => {
    const currentObj = mongoObjectives.find(o => o.categoryId === categoryId);
    return currentObj?.targetValue ?? 0;
  };

  // Sauvegarder un objectif dans MongoDB
  const saveObjectiveToMongo = async (categoryId: string, targetValue: number) => {
    if (!token) return null;
    try {
      const result = await api.createObjective({
        categoryId,
        objectiveType: 'monthly',
        year,
        month,
        targetValue
      });
      return result;
    } catch (err) {
      console.error('Erreur sauvegarde objectif:', err);
      return null;
    }
  };

  // Supprimer un objectif de MongoDB
  const deleteObjectiveFromMongo = async (id: string) => {
    if (!token) return false;
    try {
      await api.deleteObjective(id);
      return true;
    } catch (err) {
      console.error('Erreur suppression objectif:', err);
      return false;
    }
  };

  const MONTH_NAMES = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
  ];

  const MONTH_NAMES_SHORT = [
    'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun',
    'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc',
  ];

  const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  const handlePrevMonth = () => {
    const d = new Date(displayYear, displayMonth - 2, 1);
    setDisplayYear(d.getFullYear());
    setDisplayMonth(d.getMonth() + 1);
  };

  const handleNextMonth = () => {
    const d = new Date(displayYear, displayMonth, 1);
    setDisplayYear(d.getFullYear());
    setDisplayMonth(d.getMonth() + 1);
  };

  const selectMonth = (m: number) => {
    setDisplayYear(pickerYear);
    setDisplayMonth(m);
    setShowMonthPicker(false);
  };

  // Build rows: une ligne par catégorie (utilise mongoObjectives)
  const rows = useMemo(() => {
    return categories.map(cat => {
      const obj = mongoObjectives.find(o => o.categoryId === cat.id);
      const totalSold = getTotalSoldForCategory(cat.id);
      const target = obj?.targetValue ?? 0;
      const pct = target > 0 ? (totalSold / target) * 100 : 0;

      return {
        category: cat,
        objective: obj,
        totalSold,
        target,
        percentage: pct,
      };
    });
  }, [categories, mongoObjectives, salesData, allSubCategories]);

  // Filtrer pour n'afficher que les catégories qui ont des objectifs OU des ventes
  const visibleRows = useMemo(() => {
    return rows.filter(row => row.target > 0 || row.totalSold > 0);
  }, [rows]);

  const totalTarget = visibleRows.reduce((a, r) => a + r.target, 0);
  const totalCurrent = visibleRows.reduce((a, r) => a + r.totalSold, 0);
  const overallPct = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;

  const categoriesWithoutObjective = visibleRows.filter(r => r.target === 0 && r.totalSold > 0);

  const startEdit = (obj: Objective) => {
    setEditingId(obj.id);
    setEditTarget(obj.targetValue);
  };

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      const updated = await api.updateObjective(id, { targetValue: editTarget });
      if (updated) {
        setMongoObjectives(prev => prev.map(obj => 
          obj.id === id ? { ...obj, targetValue: editTarget } : obj
        ));
        addNotification('success', 'Objectif mis à jour');
        ActivityStore.add({ type: 'update', message: `Objectif modifié: ${editTarget} unités`, userId: user?.id || '' });
      }
    } catch (err) {
      console.error('Erreur mise à jour:', err);
      addNotification('error', 'Erreur lors de la mise à jour');
    } finally {
      setSaving(false);
      setEditingId(null);
    }
  };

  const handleAdd = async () => {
    if (!newCatId || newTarget <= 0 || !user) return;
    setSaving(true);
    try {
      const newObjective = await saveObjectiveToMongo(newCatId, newTarget);
      if (newObjective) {
        setMongoObjectives(prev => [...prev, newObjective]);
        addNotification('success', `Objectif créé pour ${monthNames[month - 1]} ${year}`);
        ActivityStore.add({ type: 'create', message: `Nouvel objectif: ${newTarget} unités pour ${monthNames[month - 1]} ${year}`, userId: user.id });
      }
    } catch (err) {
      console.error('Erreur création:', err);
      addNotification('error', 'Erreur lors de la création');
    } finally {
      setSaving(false);
      setShowAddModal(false);
    }
  };

  // Fonction améliorée pour gérer le changement de catégorie
  const handleCategoryChange = (catId: string) => {
    setNewCatId(catId);
    
    // Chercher si un objectif existe déjà pour cette catégorie
    const existingObjective = mongoObjectives.find(o => o.categoryId === catId);
    
    if (existingObjective) {
      // Si un objectif existe, afficher sa valeur
      setNewTarget(existingObjective.targetValue);
      console.log(`Objectif existant pour ${catId}: ${existingObjective.targetValue}`);
    } else {
      // Sinon, suggérer la valeur des ventes actuelles ou 100 par défaut
      const currentSold = getTotalSoldForCategory(catId);
      const suggestedTarget = currentSold > 0 ? currentSold : 100;
      setNewTarget(suggestedTarget);
      console.log(`Nouvel objectif suggéré pour ${catId}: ${suggestedTarget} (ventes: ${currentSold})`);
    }
  };

  // Fonction pour ouvrir le modal avec la catégorie sélectionnée
  const openAddModal = (categoryId?: string) => {
    if (categoryId) {
      setNewCatId(categoryId);
      handleCategoryChange(categoryId);
    } else {
      setNewCatId(categories[0]?.id || '');
      if (categories[0]?.id) {
        handleCategoryChange(categories[0].id);
      } else {
        setNewTarget(100);
      }
    }
    setShowAddModal(true);
  };

  const handleDelete = async (id: string, categoryName: string) => {
    if (!confirm(`Supprimer l'objectif pour ${categoryName} ?`)) return;
    setSaving(true);
    try {
      const success = await deleteObjectiveFromMongo(id);
      if (success) {
        setMongoObjectives(prev => prev.filter(obj => obj.id !== id));
        addNotification('success', 'Objectif supprimé');
      }
    } catch (err) {
      console.error('Erreur suppression:', err);
      addNotification('error', 'Erreur lors de la suppression');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = async () => {
    if (!user) return;
    setSaving(true);
    let added = 0;
    for (const row of categoriesWithoutObjective) {
      const newObjective = await saveObjectiveToMongo(row.category.id, row.totalSold);
      if (newObjective) {
        setMongoObjectives(prev => [...prev, newObjective]);
        added++;
      }
    }
    if (added > 0) {
      addNotification('success', `${added} objectif(s) créés avec la valeur des ventes réelles.`);
    } else {
      addNotification('info', 'Tous les objectifs existent déjà pour cette période.');
    }
    setSaving(false);
  };

  // Close month picker on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowMonthPicker(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (loading && salesData.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-500">Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50/50">
      <div className="bg-white border-b border-gray-200">
        <div className="px-4 lg:px-6 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Objectifs</h1>
              <p className="text-sm text-gray-500 mt-0.5">Définissez et suivez vos objectifs de vente mensuels</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 bg-gray-50 rounded-xl border border-gray-200 p-1">
                <button onClick={handlePrevMonth}
                  className="p-2 rounded-lg hover:bg-white hover:shadow-sm transition-all">
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                </button>
                <div className="relative" ref={pickerRef}>
                  <button
                    onClick={() => { setPickerYear(displayYear); setShowMonthPicker(!showMonthPicker); }}
                    className="flex items-center gap-2 px-3 py-1.5 min-w-[160px] justify-center hover:bg-white rounded-lg transition-colors cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-semibold text-gray-800">{MONTH_NAMES[displayMonth - 1]} {displayYear}</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${showMonthPicker ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {showMonthPicker && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute top-full mt-2 left-1/2 -translate-x-1/2 z-50 bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 w-[280px]"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <button
                            onClick={() => setPickerYear(py => py - 1)}
                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4 text-gray-600" />
                          </button>
                          <span className="text-sm font-bold text-gray-800">{pickerYear}</span>
                          <button
                            onClick={() => setPickerYear(py => py + 1)}
                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <ChevronRight className="w-4 h-4 text-gray-600" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {MONTH_NAMES_SHORT.map((mName, idx) => {
                            const m = idx + 1;
                            const isSelected = pickerYear === displayYear && m === displayMonth;
                            const isCurrent = pickerYear === currentYear && m === currentMonth;
                            return (
                              <button
                                key={m}
                                onClick={() => selectMonth(m)}
                                className={`px-2 py-2 rounded-lg text-xs font-medium transition-all
                                  ${isSelected
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : isCurrent
                                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                      : 'text-gray-600 hover:bg-gray-100'
                                  }`}
                              >
                                {mName}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <button onClick={handleNextMonth}
                  className="p-2 rounded-lg hover:bg-white hover:shadow-sm transition-all">
                  <ChevronRight className="w-4 h-4 text-gray-600" />
                </button>
              </div>

              <button onClick={() => openAddModal()}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50">
                <Plus className="w-4 h-4" /> Nouvel Objectif
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        {categoriesWithoutObjective.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Target className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-800">
                  {categoriesWithoutObjective.length} catégorie(s) avec ventes mais sans objectif pour {monthNames[month - 1]} {year}
                </p>
                <p className="text-xs text-amber-600 mt-0.5">
                  {categoriesWithoutObjective.map(r => r.category.name).join(', ')}
                </p>
              </div>
            </div>
            <button onClick={handleQuickAdd} disabled={saving}
              className="flex-shrink-0 px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-medium hover:bg-amber-700 transition-colors disabled:opacity-50">
              Créer objectifs
            </button>
          </motion.div>
        )}

        {visibleRows.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white mb-6 shadow-xl shadow-blue-600/20">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <Target className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Progression Globale</h2>
                  <p className="text-sm text-blue-100">{monthNames[month - 1]} {year}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold">{overallPct.toFixed(1)}%</p>
                <p className="text-sm text-blue-100">{totalCurrent} / {totalTarget}</p>
              </div>
            </div>
            <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(overallPct, 100)}%` }}
                transition={{ duration: 1, delay: 0.3 }} className="h-full bg-white rounded-full" />
            </div>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Détails des Objectifs — {monthNames[month - 1]} {year}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Catégorie</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Objectif</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Réalisé</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Progression</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visibleRows.map((row, idx) => {
                  const pct = row.percentage;
                  const progressColor = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-orange-500' : 'bg-red-500';
                  const isEditing = editingId === row.objective?.id;

                  return (
                    <motion.tr key={row.category.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.05 }} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: row.category.color }} />
                          <span className="text-sm font-medium text-gray-700">{row.category.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isEditing ? (
                          <input type="number" value={editTarget} onChange={(e) => setEditTarget(Number(e.target.value))}
                            className="w-24 text-right px-2 py-1 border border-blue-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            autoFocus />
                        ) : (
                          <span className="text-sm font-semibold text-gray-800">
                            {row.target > 0 ? row.target : <span className="text-gray-400 italic">Non défini</span>}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-semibold text-blue-600">{row.totalSold}</span>
                      </td>
                      <td className="px-6 py-4">
                        {row.target > 0 ? (
                          <div className="flex items-center gap-3">
                            <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden min-w-[80px]">
                              <div className={`h-full rounded-full ${progressColor} transition-all`}
                                style={{ width: `${Math.min(pct, 100)}%` }} />
                            </div>
                            <span className={`text-xs font-bold min-w-[40px] text-right ${
                              pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-orange-600' : 'text-red-600'
                            }`}>
                              {pct.toFixed(0)}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">
                            {row.totalSold > 0 ? `${row.totalSold} vendus` : 'Aucune vente'}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => saveEdit(row.objective!.id)}
                              disabled={saving}
                              className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-50">
                              <Check className="w-4 h-4" />
                            </button>
                            <button onClick={() => setEditingId(null)}
                              className="p-1.5 bg-gray-50 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1">
                            {row.objective ? (
                              <>
                                <button onClick={() => startEdit(row.objective!)}
                                  disabled={saving}
                                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50">
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(row.objective!.id, row.category.name)}
                                  disabled={saving}
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            ) : (
                              row.totalSold > 0 && (
                                <button onClick={() => openAddModal(row.category.id)}
                                  disabled={saving}
                                  className="px-3 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-medium transition-colors disabled:opacity-50">
                                  <Plus className="w-3 h-3 inline mr-1" />
                                  Définir ({row.totalSold})
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {/* Add Objective Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAddModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-gray-900">Nouvel Objectif</h3>
                <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Catégorie</label>
                  <select 
                    value={newCatId} 
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                  <p className="text-sm font-medium text-blue-800">
                    📅 Période: {monthNames[month - 1]} {year}
                  </p>
                  {newCatId && (() => {
                    const currentSold = getTotalSoldForCategory(newCatId);
                    const currentObjective = getCurrentObjectiveForCategory(newCatId);
                    return (
                      <div className="mt-1 space-y-0.5">
                        {currentObjective > 0 && (
                          <p className="text-xs text-blue-600">
                            Objectif actuel: <strong>{currentObjective}</strong> unités
                          </p>
                        )}
                        {currentSold > 0 && (
                          <p className="text-xs text-blue-600">
                            Ventes réalisées: <strong>{currentSold}</strong> unités
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Objectif (unités)</label>
                  <input 
                    type="number" 
                    value={newTarget} 
                    onChange={(e) => setNewTarget(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    min={1} 
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors">
                  Annuler
                </button>
                <button onClick={handleAdd} disabled={!newCatId || newTarget <= 0 || saving}
                  className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Créer
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}