import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderOpen, Plus, ChevronDown, ChevronRight, Edit3, Trash2, X, Check,
  Package, ToggleLeft, ToggleRight, Tag, Palette, Calendar, ChevronLeft, ChevronRight as ChevronRightIcon,
} from 'lucide-react';
import { CategoryStore, SubCategoryStore } from '../store';
import type { Category, SubCategory } from '../types';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const COLORS = ['#3B82F6', '#F97316', '#10B981', '#8B5CF6', '#EF4444', '#EC4899', '#14B8A6', '#F59E0B'];
const ICONS = ['usb', 'wifi', 'router', 'chart'];

const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

export default function Categories() {
  const [tick, setTick] = useState(0);
  const [salesData, setSalesData] = useState<Record<string, number>>({});
  const [subCategoriesWithSales, setSubCategoriesWithSales] = useState<Set<string>>(new Set());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(selectedYear);
  const pickerRef = useRef<HTMLDivElement>(null);
  
  const cats = useMemo(() => CategoryStore.getAll(), [tick]);
  const allSubs = useMemo(() => SubCategoryStore.getAll(), [tick]);
  const { token } = useAuth();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddCat, setShowAddCat] = useState(false);
  const [showAddSub, setShowAddSub] = useState<string | null>(null);
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formColor, setFormColor] = useState(COLORS[0]);
  const [formIcon, setFormIcon] = useState(ICONS[0]);
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subKeywords, setSubKeywords] = useState('');

  const { addNotification } = useNotification();

  // Charger les ventes pour le mois sélectionné
  useEffect(() => {
    const loadSales = async () => {
      if (!token) return;
      try {
        const sales = await api.getDailySales(selectedYear, selectedMonth);
        
        // Grouper par sous-catégorie et créer un Set des sous-catégories avec ventes
        const salesBySubCat: Record<string, number> = {};
        const subCatsWithSales = new Set<string>();
        
        for (const sale of sales) {
          const subCatId = sale.subCategoryId;
          salesBySubCat[subCatId] = (salesBySubCat[subCatId] || 0) + sale.quantitySold;
          if (sale.quantitySold > 0) {
            subCatsWithSales.add(subCatId);
          }
        }
        setSalesData(salesBySubCat);
        setSubCategoriesWithSales(subCatsWithSales);
      } catch (err) {
        console.error('Erreur chargement ventes:', err);
        setSalesData({});
        setSubCategoriesWithSales(new Set());
      }
    };
    loadSales();
  }, [token, selectedYear, selectedMonth]);

  const getSubsForCat = (catId: string) => {
    // Récupérer toutes les sous-catégories actives de la catégorie
    const allSubsForCat = allSubs.filter(s => s.categoryId === catId && s.isActive);
    // Filtrer pour ne garder que celles qui ont des ventes dans le mois sélectionné
    return allSubsForCat.filter(sub => subCategoriesWithSales.has(sub.id));
  };

  // Filtrer les catégories : n'afficher que celles qui ont au moins une sous-catégorie avec des ventes
  const visibleCategories = useMemo(() => {
    return cats.filter(cat => {
      const activeSubsWithSales = getSubsForCat(cat.id);
      return activeSubsWithSales.length > 0;
    });
  }, [cats, allSubs, subCategoriesWithSales]);

  const handleAddCategory = () => {
    if (!formName.trim()) return;
    CategoryStore.create({ name: formName, description: formDesc, color: formColor, icon: formIcon });
    resetForm();
    setShowAddCat(false);
    setTick(t => t + 1);
    addNotification('success', `Catégorie "${formName}" créée`);
  };

  const handleEditCategory = () => {
    if (!editingCat || !formName.trim()) return;
    CategoryStore.update(editingCat.id, { name: formName, description: formDesc, color: formColor, icon: formIcon });
    resetForm();
    setEditingCat(null);
    setTick(t => t + 1);
    addNotification('success', 'Catégorie mise à jour');
  };

  const handleDeleteCategory = (id: string, name: string) => {
    if (confirm(`Supprimer la catégorie "${name}" et toutes ses sous-catégories ?`)) {
      CategoryStore.delete(id);
      setTick(t => t + 1);
      addNotification('success', `Catégorie "${name}" supprimée`);
    }
  };

  const handleToggleActive = (id: string) => {
    CategoryStore.toggleActive(id);
    setTick(t => t + 1);
    addNotification('info', 'Statut mis à jour');
  };

  const handleAddSubCategory = (catId: string) => {
    if (!subName.trim()) return;
    const keywords = subKeywords.split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
    SubCategoryStore.create({ categoryId: catId, name: subName, code: subCode || subName.replace(/\s+/g, '_').toUpperCase(), keywords });
    setSubName(''); setSubCode(''); setSubKeywords('');
    setShowAddSub(null);
    setTick(t => t + 1);
    addNotification('success', `Sous-catégorie "${subName}" ajoutée`);
  };

  const handleDeleteSub = (id: string, name: string) => {
    if (confirm(`Supprimer "${name}" ?`)) {
      SubCategoryStore.delete(id);
      setTick(t => t + 1);
      addNotification('success', 'Sous-catégorie supprimée');
    }
  };

  const openEditCat = (cat: Category) => {
    setEditingCat(cat);
    setFormName(cat.name);
    setFormDesc(cat.description);
    setFormColor(cat.color);
    setFormIcon(cat.icon);
  };

  const resetForm = () => {
    setFormName(''); setFormDesc(''); setFormColor(COLORS[0]); setFormIcon(ICONS[0]);
  };

  const handlePrevMonth = () => {
    const d = new Date(selectedYear, selectedMonth - 2, 1);
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth() + 1);
  };

  const handleNextMonth = () => {
    const d = new Date(selectedYear, selectedMonth, 1);
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth() + 1);
  };

  const selectMonth = (m: number) => {
    setSelectedYear(pickerYear);
    setSelectedMonth(m);
    setShowMonthPicker(false);
  };

  const activeCats = visibleCategories.filter(c => c.isActive).length;
  const totalSubsWithSales = Array.from(subCategoriesWithSales).length;
  const inactiveCats = visibleCategories.length - activeCats;

  // Close month picker on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowMonthPicker(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="min-h-full bg-gray-50/50">
      <div className="bg-white border-b border-gray-200">
        <div className="px-4 lg:px-6 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Catégories</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Gérez vos catégories et sous-catégories de produits
              </p>
              <p className="text-xs text-blue-600 mt-1">
                📊 Affichage des produits ayant des ventes en {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Month Picker */}
              <div className="flex items-center gap-1 bg-gray-50 rounded-xl border border-gray-200 p-1">
                <button onClick={handlePrevMonth}
                  className="p-2 rounded-lg hover:bg-white hover:shadow-sm transition-all">
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                </button>
                <div className="relative" ref={pickerRef}>
                  <button
                    onClick={() => { setPickerYear(selectedYear); setShowMonthPicker(!showMonthPicker); }}
                    className="flex items-center gap-2 px-3 py-1.5 min-w-[160px] justify-center hover:bg-white rounded-lg transition-colors cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-semibold text-gray-800">{MONTH_NAMES[selectedMonth - 1]} {selectedYear}</span>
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
                            <ChevronRightIcon className="w-4 h-4 text-gray-600" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {MONTH_NAMES.map((mName, idx) => {
                            const m = idx + 1;
                            const isSelected = pickerYear === selectedYear && m === selectedMonth;
                            const isCurrent = pickerYear === new Date().getFullYear() && m === new Date().getMonth() + 1;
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
                                {mName.substring(0, 3)}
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
                  <ChevronRightIcon className="w-4 h-4 text-gray-600" />
                </button>
              </div>

              <button onClick={() => { resetForm(); setShowAddCat(true); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm">
                <Plus className="w-4 h-4" /> Nouvelle Catégorie
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Catégories actives</p>
            <p className="text-2xl font-bold text-gray-900">{visibleCategories.length}</p>
            <p className="text-xs text-gray-400 mt-1">avec ventes en {MONTH_NAMES[selectedMonth - 1]}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Actives</p>
            <p className="text-2xl font-bold text-emerald-600">{activeCats}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Produits vendus</p>
            <p className="text-2xl font-bold text-blue-600">{totalSubsWithSales}</p>
            <p className="text-xs text-gray-400 mt-1">sous-catégories avec ventes</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Inactives</p>
            <p className="text-2xl font-bold text-gray-400">{inactiveCats}</p>
          </div>
        </div>

        {/* Info message when no data */}
        {visibleCategories.length === 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-8 text-center mb-6">
            <Calendar className="w-12 h-12 text-blue-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-blue-800 mb-2">
              Aucune vente en {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </h3>
            <p className="text-sm text-blue-600">
              Aucun produit n'a été vendu pendant cette période.
              <br />Sélectionnez un autre mois ou uploadez un fichier Excel.
            </p>
          </div>
        )}

        {/* Categories List */}
        <div className="space-y-3">
          {visibleCategories.map((cat, index) => {
            const subs = getSubsForCat(cat.id);
            if (subs.length === 0) return null;
            
            return (
              <motion.div key={cat.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpandedId(expandedId === cat.id ? null : cat.id)}>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: cat.color + '20' }}>
                      <FolderOpen className="w-5 h-5" style={{ color: cat.color }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className={`font-semibold ${cat.isActive ? 'text-gray-900' : 'text-gray-400'}`}>{cat.name}</h3>
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                        {!cat.isActive && <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">Inactive</span>}
                      </div>
                      <p className="text-sm text-gray-500">{cat.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full font-medium">{subs.length} produits vendus</span>
                    <button onClick={(e) => { e.stopPropagation(); openEditCat(cat); }}
                      className="p-1.5 hover:bg-blue-50 rounded-lg transition-colors text-gray-400 hover:text-blue-500">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleToggleActive(cat.id); }}
                      className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors">
                      {cat.isActive ? <ToggleRight className="w-6 h-6 text-emerald-500" /> : <ToggleLeft className="w-6 h-6 text-gray-400" />}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat.id, cat.name); }}
                      className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-gray-400 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {expandedId === cat.id ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                  </div>
                </div>

                <AnimatePresence>
                  {expandedId === cat.id && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                      <div className="border-t border-gray-100 bg-gray-50/50 px-5 py-4">
                        <div className="space-y-2">
                          {subs.map((sub: SubCategory) => {
                            const totalSold = salesData[sub.id] || 0;
                            return (
                              <div key={sub.id} className="flex items-center gap-4 p-3 bg-white rounded-xl border border-gray-100">
                                <Package className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <span className="text-sm font-medium text-gray-700">{sub.name}</span>
                                    <span className="text-xs font-semibold text-blue-600">{totalSold} vendus</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Tag className="w-3 h-3 text-gray-400" />
                                    <span className="text-xs text-gray-400">{sub.keywords.join(', ') || 'Aucun mot-clé'}</span>
                                  </div>
                                </div>
                                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded font-mono">{sub.code}</span>
                                <button onClick={() => handleDeleteSub(sub.id, sub.name)}
                                  className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-500">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                        <button onClick={() => { setSubName(''); setSubCode(''); setSubKeywords(''); setShowAddSub(cat.id); }}
                          className="mt-3 flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
                          <Plus className="w-4 h-4" /> Ajouter une sous-catégorie
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Add/Edit Category Modal */}
      <AnimatePresence>
        {(showAddCat || editingCat) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => { setShowAddCat(false); setEditingCat(null); }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-gray-900">{editingCat ? 'Modifier' : 'Nouvelle'} Catégorie</h3>
                <button onClick={() => { setShowAddCat(false); setEditingCat(null); }} className="p-1 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom</label>
                  <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Ex: CLE" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                  <input type="text" value={formDesc} onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Description..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <Palette className="w-3.5 h-3.5 inline mr-1" /> Couleur
                  </label>
                  <div className="flex gap-2">
                    {COLORS.map(c => (
                      <button key={c} onClick={() => setFormColor(c)}
                        className={`w-8 h-8 rounded-full transition-all ${formColor === c ? 'ring-2 ring-offset-2 ring-blue-500 scale-110' : ''}`}
                        style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => { setShowAddCat(false); setEditingCat(null); }}
                  className="flex-1 py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors">
                  Annuler
                </button>
                <button onClick={editingCat ? handleEditCategory : handleAddCategory} disabled={!formName.trim()}
                  className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" /> {editingCat ? 'Sauvegarder' : 'Créer'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add SubCategory Modal */}
      <AnimatePresence>
        {showAddSub && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAddSub(null)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-gray-900">Nouvelle Sous-catégorie</h3>
                <button onClick={() => setShowAddSub(null)} className="p-1 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom</label>
                  <input type="text" value={subName} onChange={(e) => setSubName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Ex: CLE 4G" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Code</label>
                  <input type="text" value={subCode} onChange={(e) => setSubCode(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none font-mono"
                    placeholder="CLE4G" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Mots-clés <span className="text-gray-400 font-normal">(séparés par virgule)</span>
                  </label>
                  <input type="text" value={subKeywords} onChange={(e) => setSubKeywords(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="cle 4g, clé 4g, usb 4g" />
                  <p className="text-xs text-gray-400 mt-1">Utilisés pour matcher les produits dans les fichiers Excel</p>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowAddSub(null)}
                  className="flex-1 py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors">
                  Annuler
                </button>
                <button onClick={() => handleAddSubCategory(showAddSub)} disabled={!subName.trim()}
                  className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" /> Ajouter
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}