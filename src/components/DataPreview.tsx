import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronDown, ChevronUp, AlertCircle, CheckCircle, Package,
  Calendar, Grid3x3, BarChart3, Download
} from 'lucide-react';
import type { ExcelParseResult } from '../utils/excelParser';

interface DataPreviewProps {
  parseResult: ExcelParseResult;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function DataPreview({ parseResult, onConfirm, onCancel, isLoading }: DataPreviewProps) {
  const [expandedMonths, setExpandedMonths] = useState<{ [key: string]: boolean }>({});

  const toggleMonth = (monthKey: string) => {
    setExpandedMonths(prev => ({
      ...prev,
      [monthKey]: !prev[monthKey]
    }));
  };

  // Calculate statistics
  const stats = useMemo(() => {
    let totalProducts = new Set<string>();
    let totalDays = new Set<string>();
    let totalMonths = Object.keys(parseResult.months).length;
    let totalCategories = new Set<string>();

    for (const monthKey in parseResult.months) {
      const monthList = parseResult.months[monthKey];
      for (const month of monthList) {
        for (const sale of month.sales) {
          totalProducts.add(sale.product);
          totalDays.add(sale.date);
          totalCategories.add(parseResult.productMap[sale.product] || 'OTHER');
        }
      }
    }

    return {
      products: totalProducts.size,
      days: totalDays.size,
      months: totalMonths,
      categories: totalCategories.size,
      totalRecords: parseResult.totalRecords
    };
  }, [parseResult]);

  const MONTH_NAMES: { [key: number]: string } = {
    1: 'January', 2: 'February', 3: 'March', 4: 'April',
    5: 'May', 6: 'June', 7: 'July', 8: 'August',
    9: 'September', 10: 'October', 11: 'November', 12: 'December'
  };

  const MONTH_NAMES_FR: { [key: number]: string } = {
    1: 'Janvier', 2: 'Février', 3: 'Mars', 4: 'Avril',
    5: 'Mai', 6: 'Juin', 7: 'Juillet', 8: 'Août',
    9: 'Septembre', 10: 'Octobre', 11: 'Novembre', 12: 'Décembre'
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 sticky top-0 z-10 border-b border-blue-600/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <Grid3x3 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Aperçu des données</h2>
                <p className="text-blue-100 text-sm mt-1">Vérifiez avant de télécharger</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl p-4 border border-blue-200">
              <div className="text-3xl font-bold text-blue-700">{stats.totalRecords}</div>
              <div className="text-xs text-blue-600 mt-1 font-medium">Total enregistrements</div>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-2xl p-4 border border-purple-200">
              <div className="text-3xl font-bold text-purple-700">{stats.products}</div>
              <div className="text-xs text-purple-600 mt-1 font-medium">Produits</div>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100/50 rounded-2xl p-4 border border-green-200">
              <div className="text-3xl font-bold text-green-700">{stats.days}</div>
              <div className="text-xs text-green-600 mt-1 font-medium">Jours</div>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100/50 rounded-2xl p-4 border border-orange-200">
              <div className="text-3xl font-bold text-orange-700">{stats.months}</div>
              <div className="text-xs text-orange-600 mt-1 font-medium">Mois</div>
            </div>
            <div className="bg-gradient-to-br from-pink-50 to-pink-100/50 rounded-2xl p-4 border border-pink-200">
              <div className="text-3xl font-bold text-pink-700">{stats.categories}</div>
              <div className="text-xs text-pink-600 mt-1 font-medium">Catégories</div>
            </div>
          </div>

          {/* Products Mapping */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
            <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Package className="w-4 h-4" />
              Mappage Produit → Catégorie
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {Object.entries(parseResult.productMap).map(([product, category]) => (
                <div key={product} className="bg-white rounded-lg p-2 border border-slate-200 text-sm">
                  <span className="font-medium text-slate-800">{product}</span>
                  <span className="text-slate-500 mx-1">→</span>
                  <span className="text-blue-600 font-semibold">{category}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Warnings */}
          {parseResult.warnings.length > 0 && (
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4">
              <h3 className="font-bold text-amber-900 mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Alertes
              </h3>
              <ul className="space-y-2">
                {parseResult.warnings.map((warning, idx) => (
                  <li key={idx} className="text-sm text-amber-800 flex items-start gap-2">
                    <span className="text-amber-600 font-bold mt-0.5">•</span>
                    <span>{warning}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Monthly Data Breakdown */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Données par mois
            </h3>
            {Object.entries(parseResult.months).map(([monthKey, monthList]) => {
              const [year, month] = monthKey.split('-').map(Number);
              const monthName = MONTH_NAMES_FR[month];
              const isExpanded = expandedMonths[monthKey];
              const totalSalesInMonth = monthList.reduce((sum, m) => sum + m.sales.length, 0);

              return (
                <div key={monthKey} className="border border-slate-200 rounded-2xl overflow-hidden">
                  <button
                    onClick={() => toggleMonth(monthKey)}
                    className="w-full bg-gradient-to-r from-slate-50 to-slate-100 px-4 py-3 flex items-center justify-between hover:from-slate-100 hover:to-slate-200 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Calendar className="w-4 h-4 text-slate-600" />
                      <div className="text-left">
                        <h4 className="font-bold text-slate-900">{monthName} {year}</h4>
                        <p className="text-xs text-slate-500">{totalSalesInMonth} enregistrements</p>
                      </div>
                    </div>
                    <motion.div
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown className="w-4 h-4 text-slate-600" />
                    </motion.div>
                  </button>

                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-slate-200 bg-white p-4"
                    >
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {monthList[0]?.sales.slice(0, 20).map((sale, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm bg-slate-50 p-2 rounded-lg">
                            <span className="text-slate-800">{sale.date}</span>
                            <span className="font-medium text-slate-600">{sale.product}</span>
                            <span className="text-blue-600 font-bold">×{sale.quantity}</span>
                          </div>
                        ))}
                        {monthList[0]?.sales.length > 20 && (
                          <p className="text-xs text-slate-500 text-center py-2">
                            ...et {monthList[0].sales.length - 20} autres
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-6 flex gap-3 border-t border-slate-200 sticky bottom-0">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-3 bg-slate-200 text-slate-800 rounded-xl font-semibold hover:bg-slate-300 transition-colors disabled:opacity-50"
            disabled={isLoading}
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading || parseResult.warnings.some(w => w.includes('erreur'))}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Téléchargement...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Confirmer</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
