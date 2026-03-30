import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, RefreshCw, Download, FileSpreadsheet, FileText,
  ChevronDown, Filter, X, CalendarDays, ChevronLeft, ChevronRight,
  AlertTriangle
} from 'lucide-react';
import StatsCard from '../components/dashboard/StatsCard';
import PerformanceChart from '../components/dashboard/PerformanceChart';
import AlertsPanel from '../components/dashboard/AlertsPanel';
import TopProducts from '../components/dashboard/TopProducts';
import MonthlyTrend from '../components/dashboard/MonthlyTrend';
import { StoreUtils } from '../store';
import type { CategoryPerformance } from '../types';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

const MONTH_NAMES_SHORT = [
  'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun',
  'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc',
];

interface PeriodPreset {
  id: string;
  label: string;
  icon: string;
  getRange: (daysInMonth: number) => { start: number; end: number };
}

const PRESETS: PeriodPreset[] = [
  { id: 'full', label: 'Mois complet', icon: '📅', getRange: (d) => ({ start: 1, end: d }) },
  { id: 'first-half', label: '1ère quinzaine', icon: '1️⃣', getRange: () => ({ start: 1, end: 15 }) },
  { id: 'second-half', label: '2ème quinzaine', icon: '2️⃣', getRange: (d) => ({ start: 16, end: d }) },
  { id: 'first-10', label: '10 premiers jours', icon: '🔟', getRange: () => ({ start: 1, end: 10 }) },
  { id: 'last-7', label: '7 derniers jours', icon: '7️⃣', getRange: (d) => ({ start: Math.max(1, d - 6), end: d }) },
  { id: 'last-10', label: '10 derniers jours', icon: '🗓️', getRange: (d) => ({ start: Math.max(1, d - 9), end: d }) },
  { id: 'custom', label: 'Personnalisé', icon: '✏️', getRange: (d) => ({ start: 1, end: d }) },
];

interface DashboardSummary {
  period: { year: number; month: number };
  categories: CategoryPerformance[];
  overall: {
    totalSold: number;
    totalObjective: number;
    completionRate: number;
  };
  alerts: any[];
}

export default function Dashboard() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  const defaultMonth = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [displayYear, setDisplayYear] = useState(() => {
    const [y] = selectedMonth.split('-').map(Number);
    return y;
  });
  const [displayMonth, setDisplayMonth] = useState(() => {
    const [, m] = selectedMonth.split('-').map(Number);
    return m;
  });
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(currentYear);
  const exportRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const { addNotification } = useNotification();
  const { user, token } = useAuth();
  const isAdminOrManager = user?.role === 'admin' || user?.role === 'manager';

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);

  const [year, month] = selectedMonth.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();

  const [activePreset, setActivePreset] = useState('full');
  const [startDay, setStartDay] = useState(1);
  const [endDay, setEndDay] = useState(daysInMonth);

  useEffect(() => {
    const dim = new Date(year, month, 0).getDate();
    if (activePreset !== 'custom') {
      const preset = PRESETS.find(p => p.id === activePreset);
      if (preset) {
        const range = preset.getRange(dim);
        setStartDay(range.start);
        setEndDay(range.end);
      }
    } else {
      setStartDay(prev => Math.min(prev, dim));
      setEndDay(prev => Math.min(prev, dim));
    }
  }, [year, month, activePreset]);

  const isFiltered = activePreset !== 'full';

  const loadDashboardData = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const [summaryData, trend, products, monthly] = await Promise.allSettled([
        api.getDashboardSummary(year, month, startDay, endDay),
        api.getDashboardTrend(year, month, startDay, endDay),
        api.getTopProducts(year, month, startDay, endDay, 6),
        api.getMonthlyTrend(year, 6)
      ]);
      
      if (summaryData.status === 'fulfilled') {
        setSummary(summaryData.value);
      } else {
        console.error('Erreur summary:', summaryData.reason);
        setSummary(null);
      }
      
      if (trend.status === 'fulfilled') {
        setTrendData(trend.value);
      } else {
        console.error('Erreur trend:', trend.reason);
        setTrendData([]);
      }
      
      if (products.status === 'fulfilled') {
        setTopProducts(products.value);
      } else {
        console.error('Erreur top products:', products.reason);
        setTopProducts([]);
      }
      
      if (monthly.status === 'fulfilled') {
        setMonthlyTrend(monthly.value);
      } else {
        console.error('Erreur monthly trend:', monthly.reason);
        setMonthlyTrend([]);
      }
      
      try {
        const activitiesData = await api.getActivities(8);
        setActivities(activitiesData);
      } catch (e) {
        setActivities([]);
      }
      
      const hasAnyData = summaryData.status === 'fulfilled' || trend.status === 'fulfilled';
      if (!hasAnyData) {
        setError('Impossible de charger les données. Vérifiez votre connexion.');
      }
      
    } catch (err) {
      console.error('Erreur chargement dashboard:', err);
      setError('Erreur lors du chargement du tableau de bord');
      addNotification('error', 'Erreur lors du chargement du tableau de bord');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [year, month, startDay, endDay, token]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
    setTimeout(() => setRefreshing(false), 600);
  };

  const handlePresetSelect = (presetId: string) => {
    setActivePreset(presetId);
    if (presetId !== 'custom') {
      const preset = PRESETS.find(p => p.id === presetId)!;
      const range = preset.getRange(daysInMonth);
      setStartDay(range.start);
      setEndDay(range.end);
      setShowFilterPanel(false);
    }
  };

  const handleCustomRange = (start: number, end: number) => {
    const clampedStart = Math.max(1, Math.min(start, daysInMonth));
    const clampedEnd = Math.max(clampedStart, Math.min(end, daysInMonth));
    setStartDay(clampedStart);
    setEndDay(clampedEnd);
    setActivePreset('custom');
  };

  const handleResetFilter = () => {
    setActivePreset('full');
    setStartDay(1);
    setEndDay(daysInMonth);
    setShowFilterPanel(false);
  };

  const handleMonthYearChange = (newYear: number, newMonth: number) => {
    setDisplayYear(newYear);
    setDisplayMonth(newMonth);
    setSelectedMonth(`${newYear}-${String(newMonth).padStart(2, '0')}`);
    handleResetFilter();
  };

  const handlePrevMonth = () => {
    const d = new Date(displayYear, displayMonth - 2, 1);
    handleMonthYearChange(d.getFullYear(), d.getMonth() + 1);
  };

  const handleNextMonth = () => {
    const d = new Date(displayYear, displayMonth, 1);
    handleMonthYearChange(d.getFullYear(), d.getMonth() + 1);
  };

  const selectMonth = (m: number) => {
    handleMonthYearChange(pickerYear, m);
    setShowMonthPicker(false);
  };

  const handleExportExcel = () => {
    try {
      StoreUtils.exportDashboardExcel(year, month);
      addNotification('success', 'Rapport Excel exporté avec succès');
    } catch { 
      addNotification('error', "Erreur lors de l'exportation"); 
    }
    setShowExportMenu(false);
  };

  const handleExportCSV = () => {
    try {
      StoreUtils.exportDashboardCSV(year, month);
      addNotification('success', 'Rapport CSV exporté avec succès');
    } catch { 
      addNotification('error', "Erreur lors de l'exportation"); 
    }
    setShowExportMenu(false);
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setShowExportMenu(false);
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setShowFilterPanel(false);
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowMonthPicker(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const getFilterLabel = (): string => {
    if (activePreset === 'full') return MONTH_NAMES[month - 1] + ' ' + year;
    if (activePreset === 'custom') return `${startDay} - ${endDay} ${MONTH_NAMES_SHORT[month - 1]} ${year}`;
    const p = PRESETS.find(pr => pr.id === activePreset);
    return p ? p.label : '';
  };

  const overallCard: CategoryPerformance | null = summary ? {
    id: 'total', 
    name: 'TOTAL', 
    color: '#8B5CF6', 
    icon: 'chart',
    totalSold: summary.overall.totalSold,
    objective: summary.overall.totalObjective || null,
    completionRate: summary.overall.completionRate,
    status: summary.overall.completionRate >= 80 ? 'success' : summary.overall.completionRate >= 50 ? 'warning' : 'danger',
    subCategories: [], 
    trend: 'up',
  } : null;

  const allCards: CategoryPerformance[] = summary && overallCard ? [...summary.categories, overallCard] : [];

  const activityColors: Record<string, string> = {
    upload: 'bg-emerald-500', update: 'bg-blue-500', alert: 'bg-orange-500',
    login: 'bg-gray-400', create: 'bg-purple-500', delete: 'bg-red-500',
  };

  const formatTime = (ts: string) => {
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "À l'instant";
    if (mins < 60) return `Il y a ${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `Il y a ${hrs}h`;
    return `Il y a ${Math.floor(hrs / 24)}j`;
  };

  const hasData = summary && summary.overall.totalSold > 0;
  const dayNumbers = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50">
        <div className="text-center p-8 bg-white rounded-2xl shadow-lg max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Erreur de chargement</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={loadDashboardData}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-slate-900 border-b border-blue-800 shadow-lg relative z-40">
        <div className="absolute inset-0 opacity-10 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-slate-400 rounded-full blur-3xl" />
        </div>
        <div className="px-4 lg:px-6 py-5 relative z-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">Tableau de Bord</h1>
              <p className="text-sm text-blue-200 mt-1">
                Vue d'ensemble des performances — <span className="font-semibold text-blue-100 bg-blue-800/30 px-2 py-1 rounded-lg inline-block mt-1">{getFilterLabel()}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleRefresh} disabled={refreshing}
                className="p-2.5 hover:bg-blue-700/50 rounded-xl transition-all border border-blue-700/50 hover:border-blue-600 backdrop-blur-sm hover:shadow-lg hover:shadow-blue-500/20"
                title="Rafraîchir">
                <RefreshCw className={`w-4 h-4 text-blue-200 ${refreshing ? 'animate-spin' : ''}`} />
              </button>

              {/* Export button with higher z-index container */}
              <div className="relative z-[200]" ref={exportRef}>
                <button onClick={() => setShowExportMenu(!showExportMenu)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl text-sm font-medium hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg hover:shadow-xl hover:shadow-blue-600/30 border border-blue-500/50">
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Exporter</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {showExportMenu && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10, scale: 0.95 }} 
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-3 bg-gradient-to-br from-white to-slate-50 rounded-2xl shadow-2xl border border-blue-100 py-2 w-72 z-[300] backdrop-blur-sm"
                  >
                    <div className="px-4 py-3 border-b border-blue-100 bg-gradient-to-r from-blue-50/50 to-slate-50/50">
                      <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Exporter le rapport</p>
                      <p className="text-xs text-slate-500 mt-1 font-medium">{getFilterLabel()}</p>
                    </div>
                    <button onClick={handleExportExcel}
                      className="w-full flex items-center gap-3 px-4 py-3.5 text-sm text-slate-700 hover:bg-gradient-to-r hover:from-emerald-50/80 hover:to-emerald-50/40 hover:text-emerald-700 transition-all border-l-4 border-emerald-600/20 hover:border-emerald-600 group">
                      <div className="w-10 h-10 bg-gradient-to-br from-emerald-100 to-emerald-50 rounded-xl flex items-center justify-center group-hover:shadow-lg transition-all">
                        <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-bold text-slate-800">Excel (.xlsx)</p>
                        <p className="text-xs text-slate-500 mt-0.5">Rapport multi-onglets</p>
                      </div>
                    </button>
                    <button onClick={handleExportCSV}
                      className="w-full flex items-center gap-3 px-4 py-3.5 text-sm text-slate-700 hover:bg-gradient-to-r hover:from-blue-50/80 hover:to-blue-50/40 hover:text-blue-700 transition-all border-l-4 border-blue-600/20 hover:border-blue-600 group">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl flex items-center justify-center group-hover:shadow-lg transition-all">
                        <FileText className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-bold text-slate-800">CSV (.csv)</p>
                        <p className="text-xs text-slate-500 mt-0.5">Compatible tous tableurs</p>
                      </div>
                    </button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Period Filter Bar - reduced z-index */}
      <div className="bg-white/80 backdrop-blur-md border-b border-blue-100 shadow-sm sticky top-0 z-30">
        <div className="px-4 lg:px-6 py-4">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            {/* Month Navigator */}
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
                        <button onClick={() => setPickerYear(py => py - 1)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                          <ChevronLeft className="w-4 h-4 text-gray-600" />
                        </button>
                        <span className="text-sm font-bold text-gray-800">{pickerYear}</span>
                        <button onClick={() => setPickerYear(py => py + 1)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                          <ChevronRight className="w-4 h-4 text-gray-600" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {MONTH_NAMES_SHORT.map((mName, idx) => {
                          const m = idx + 1;
                          const isSelected = pickerYear === displayYear && m === displayMonth;
                          const isCurrent = pickerYear === currentYear && m === currentMonth;
                          return (
                            <button key={m} onClick={() => selectMonth(m)}
                              className={`px-2 py-2 rounded-lg text-xs font-medium transition-all
                                ${isSelected ? 'bg-blue-600 text-white shadow-sm' : isCurrent ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'text-gray-600 hover:bg-gray-100'}`}>
                              {mName}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <button onClick={handleNextMonth} className="p-2 rounded-lg hover:bg-white hover:shadow-sm transition-all">
                <ChevronRight className="w-4 h-4 text-gray-600" />
              </button>
            </div>

            <div className="hidden md:block w-px h-10 bg-gradient-to-b from-transparent via-blue-300 to-transparent" />

            {/* Quick Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              {PRESETS.filter(p => p.id !== 'custom').map(preset => (
                <button key={preset.id} onClick={() => handlePresetSelect(preset.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border backdrop-blur-sm
                    ${activePreset === preset.id
                      ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white border-blue-500 shadow-lg shadow-blue-500/30 hover:shadow-xl'
                      : 'bg-white text-slate-700 border-blue-100 hover:bg-blue-50 hover:border-blue-300 hover:shadow-md'
                    }`}>
                  <span>{preset.icon}</span>
                  <span className="hidden lg:inline">{preset.label}</span>
                  <span className="lg:hidden">{
                    preset.id === 'full' ? 'Tout' :
                    preset.id === 'first-half' ? '1-15' :
                    preset.id === 'second-half' ? '16+' :
                    preset.id === 'first-10' ? '1-10' :
                    preset.id === 'last-7' ? '7J' : '10J'
                  }</span>
                </button>
              ))}

              {/* Custom Range Button */}
              <div className="relative" ref={filterRef}>
                <button onClick={() => setShowFilterPanel(!showFilterPanel)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
                    ${activePreset === 'custom'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
                    }`}>
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>{activePreset === 'custom' ? `Jour ${startDay} → ${endDay}` : 'Personnalisé'}</span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                <AnimatePresence>
                  {showFilterPanel && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 w-[380px] z-50"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <CalendarDays className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-gray-800">Période personnalisée</h3>
                            <p className="text-xs text-gray-400">{MONTH_NAMES[month - 1]} {year}</p>
                          </div>
                        </div>
                        <button onClick={() => setShowFilterPanel(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                          <X className="w-4 h-4 text-gray-400" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3 mb-4">
                        <div className="flex-1">
                          <label className="block text-xs font-medium text-gray-500 mb-1.5">Du jour</label>
                          <div className="relative">
                            <input type="number" min={1} max={endDay} value={startDay}
                              onChange={(e) => handleCustomRange(parseInt(e.target.value) || 1, endDay)}
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                              {MONTH_NAMES_SHORT[month - 1]}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-end pb-1">
                          <div className="w-6 h-0.5 bg-gray-300 mb-3" />
                        </div>
                        <div className="flex-1">
                          <label className="block text-xs font-medium text-gray-500 mb-1.5">Au jour</label>
                          <div className="relative">
                            <input type="number" min={startDay} max={daysInMonth} value={endDay}
                              onChange={(e) => handleCustomRange(startDay, parseInt(e.target.value) || daysInMonth)}
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                              {MONTH_NAMES_SHORT[month - 1]}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mb-4">
                        <p className="text-xs font-medium text-gray-500 mb-2">Sélection visuelle</p>
                        <div className="grid grid-cols-7 gap-1">
                          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
                            <div key={i} className="text-center text-[10px] font-medium text-gray-400 py-1">{d}</div>
                          ))}
                          {Array.from({ length: (new Date(year, month - 1, 1).getDay() + 6) % 7 }, (_, i) => (
                            <div key={`empty-${i}`} />
                          ))}
                          {dayNumbers.map(d => {
                            const inRange = d >= startDay && d <= endDay;
                            const isStart = d === startDay;
                            const isEnd = d === endDay;
                            return (
                              <button key={d}
                                onClick={() => {
                                  if (d < startDay) handleCustomRange(d, endDay);
                                  else if (d > endDay) handleCustomRange(startDay, d);
                                  else if (d === startDay && d === endDay) {}
                                  else if (Math.abs(d - startDay) < Math.abs(d - endDay)) handleCustomRange(d, endDay);
                                  else handleCustomRange(startDay, d);
                                }}
                                className={`relative text-xs font-medium py-1.5 rounded-md transition-all
                                  ${inRange
                                    ? isStart || isEnd
                                      ? 'bg-blue-600 text-white shadow-sm'
                                      : 'bg-blue-100 text-blue-700'
                                    : 'text-gray-600 hover:bg-gray-100'
                                  }`}>
                                {d}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <div className="text-xs text-gray-500">
                          <span className="font-semibold text-blue-600">{endDay - startDay + 1}</span> jour(s) sélectionné(s)
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={handleResetFilter}
                            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                            Réinitialiser
                          </button>
                          <button onClick={() => setShowFilterPanel(false)}
                            className="px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                            Appliquer
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <AnimatePresence>
              {isFiltered && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center gap-2 ml-auto"
                >
                  <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full text-xs font-medium border border-blue-200">
                    <Filter className="w-3 h-3" />
                    <span>
                      {activePreset === 'custom'
                        ? `${startDay} ${MONTH_NAMES_SHORT[month - 1]} → ${endDay} ${MONTH_NAMES_SHORT[month - 1]} ${year}`
                        : PRESETS.find(p => p.id === activePreset)?.label
                      }
                    </span>
                    <button onClick={handleResetFilter} className="hover:bg-blue-100 rounded-full p-0.5 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 lg:p-8 space-y-8 max-w-7xl mx-auto">
        {!hasData && !loading && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/60 rounded-3xl p-8 text-center shadow-lg">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-100 to-amber-50 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-md">
              <Calendar className="w-10 h-10 text-amber-600" />
            </div>
            <h3 className="text-xl font-bold bg-gradient-to-r from-amber-900 to-orange-800 bg-clip-text text-transparent mb-2">
              Aucune donnée pour cette période
            </h3>
            <p className="text-sm text-amber-700 max-w-md mx-auto font-medium">
              {isFiltered
                ? `Aucune vente enregistrée du ${startDay} au ${endDay} ${MONTH_NAMES[month - 1]} ${year}. Essayez d'élargir la période.`
                : `Aucune vente enregistrée pour ${MONTH_NAMES[month - 1]} ${year}. Uploadez un fichier Excel depuis la page Upload.`
              }
            </p>
            {isFiltered && (
              <button onClick={handleResetFilter}
                className="mt-5 px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-xl text-sm font-semibold hover:from-amber-700 hover:to-amber-800 transition-all shadow-lg hover:shadow-xl">
                Voir le mois complet
              </button>
            )}
          </motion.div>
        )}

        {hasData && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              {allCards.map((perf, i) => (
                <StatsCard key={perf.id} perf={perf} delay={i * 0.1} />
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <motion.div className="lg:col-span-2" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }}>
                <PerformanceChart data={trendData} year={year} month={month} />
              </motion.div>
              {isAdminOrManager && summary?.alerts && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>
                  <AlertsPanel alerts={summary.alerts} />
                </motion.div>
              )}
            </div>

            {/* Bottom Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                <TopProducts products={topProducts} />
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
                <MonthlyTrend data={monthlyTrend} />
              </motion.div>

              {isAdminOrManager && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
                  className="bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-lg p-7 border border-blue-100 hover:shadow-xl transition-all">
                  <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">Activité Récente</h3>
                  <div className="space-y-3">
                    {activities.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-6 font-medium">Aucune activité</p>
                    ) : (
                      activities.map((activity, idx) => (
                        <div key={activity.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-blue-50/50 transition-colors group">
                          <div className="relative">
                            <div className={`w-3 h-3 rounded-full mt-1.5 ${activityColors[activity.type] || 'bg-slate-400'} shadow-md`} />
                            {idx < activities.length - 1 && (
                              <div className="absolute top-5 left-1.5 w-0.5 h-5 bg-gradient-to-b from-blue-200 to-transparent" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-slate-700 leading-snug font-medium">{activity.message}</p>
                            <p className="text-xs text-slate-400 mt-1 font-medium">{formatTime(activity.timestamp)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}