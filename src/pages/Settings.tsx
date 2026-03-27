import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bell, Database, Save, Check, Trash2, Loader, Calendar, RefreshCw, AlertTriangle } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function Settings() {
  const [alertThreshold, setAlertThreshold] = useState(80);
  const [saved, setSaved] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const { addNotification } = useNotification();
  const { token } = useAuth();

  // État pour l'année et les mois sélectionnés
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);

  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  // États pour les statistiques réelles (basées sur les ventes MongoDB)
  const [salesStats, setSalesStats] = useState<Record<number, Record<number, number>>>({});
  const [loadingStats, setLoadingStats] = useState(false);
  const [yearsWithData, setYearsWithData] = useState<number[]>([]);
  const [availableMonths, setAvailableMonths] = useState<Set<number>>(new Set());

  // Charger les préférences utilisateur (seulement le seuil d'alerte)
  useEffect(() => {
    const savedThreshold = localStorage.getItem('alertThreshold');
    if (savedThreshold) {
      setAlertThreshold(parseInt(savedThreshold));
    }
  }, []);

  // Fonction pour charger les statistiques réelles depuis MongoDB
  const loadRealStats = async () => {
    if (!token) return;
    
    setLoadingStats(true);
    try {
      // Récupérer TOUTES les ventes via l'API
      const allSales = await api.getDailySales();
      
      // Grouper par année et mois
      const stats: Record<number, Record<number, number>> = {};
      const years = new Set<number>();
      
      for (const sale of allSales) {
        if (sale.saleDate) {
          const [year, month] = sale.saleDate.split('-').map(Number);
          if (year && month) {
            years.add(year);
            if (!stats[year]) stats[year] = {};
            stats[year][month] = (stats[year][month] || 0) + 1;
          }
        }
      }
      
      setSalesStats(stats);
      setYearsWithData(Array.from(years).sort((a, b) => b - a));
      
      // Si l'année sélectionnée n'a pas de données, sélectionner la dernière année avec données
      if (yearsWithData.length > 0 && !stats[selectedYear]) {
        setSelectedYear(yearsWithData[0]);
      }
      
    } catch (error) {
      console.error('Erreur chargement stats:', error);
      addNotification('error', 'Erreur lors du chargement des statistiques');
    } finally {
      setLoadingStats(false);
    }
  };

  // Charger les statistiques au montage
  useEffect(() => {
    loadRealStats();
  }, [token]);

  // Mettre à jour les mois disponibles quand l'année change
  useEffect(() => {
    if (salesStats[selectedYear]) {
      const monthsWithData = new Set(Object.keys(salesStats[selectedYear]).map(Number));
      setAvailableMonths(monthsWithData);
    } else {
      setAvailableMonths(new Set());
    }
  }, [selectedYear, salesStats]);

  const handleSave = () => {
    localStorage.setItem('alertThreshold', String(alertThreshold));
    setSaved(true);
    addNotification('success', 'Paramètres sauvegardés');
    setTimeout(() => setSaved(false), 2000);
  };

  // Supprimer les mois sélectionnés de la base de données
  const handleReset = async () => {
    if (!token) {
      addNotification('error', 'Vous devez être connecté');
      return;
    }

    if (selectedMonths.length === 0) {
      addNotification('error', 'Sélectionnez au moins un mois');
      return;
    }

    // Vérifier quels mois ont réellement des données
    const monthsToDelete: number[] = [];
    const missingMonths: number[] = [];

    for (const month of selectedMonths) {
      if (availableMonths.has(month)) {
        monthsToDelete.push(month);
      } else {
        missingMonths.push(month);
      }
    }

    // Afficher un message pour les mois qui n'existent pas
    if (missingMonths.length > 0) {
      const missingNames = missingMonths.map(m => monthNames[m - 1]).join(', ');
      addNotification('warning', `⚠️ Les mois suivants n'ont pas de données dans la base: ${missingNames}`);
    }

    if (monthsToDelete.length === 0) {
      addNotification('error', `Aucune donnée trouvée pour ${selectedYear}. Aucune suppression effectuée.`);
      setShowConfirmReset(false);
      return;
    }

    setResetting(true);
    addNotification('info', `🔄 Suppression des données pour ${selectedYear}...`);

    let deletedCount = 0;

    try {
      for (const month of monthsToDelete) {
        const monthName = monthNames[month - 1];
        console.log(`🗑️ Suppression des ventes de ${monthName} ${selectedYear}...`);
        
        try {
          const result = await api.deleteDailySalesMonth(selectedYear, month);
          console.log(`✅ ${monthName} ${selectedYear}: ${result.deleted} enregistrements supprimés`);
          
          if (result.deleted > 0) {
            deletedCount += result.deleted;
            addNotification('info', `${monthName}: ${result.deleted} ventes supprimées`);
          } else {
            addNotification('warning', `${monthName}: Aucune donnée trouvée`);
          }
        } catch (e: any) {
          console.error(`Erreur suppression ${monthName}:`, e);
          addNotification('error', `Erreur ${monthName}: ${e.message || 'Erreur inconnue'}`);
        }
      }

      if (deletedCount > 0) {
        // Recharger les statistiques après suppression
        await loadRealStats();
        addNotification('success', `✅ ${deletedCount} enregistrements supprimés pour ${selectedYear} !`);
      } else {
        addNotification('warning', `⚠️ Aucune donnée trouvée pour les mois sélectionnés en ${selectedYear}.`);
      }
      
      // Réinitialiser la sélection
      setSelectedMonths([]);
      
    } catch (error) {
      console.error('Erreur reset:', error);
      addNotification('error', 'Erreur lors de la réinitialisation');
    } finally {
      setResetting(false);
      setShowConfirmReset(false);
    }
  };

  // Obtenir le total des ventes pour l'année sélectionnée
  const getYearTotal = (year: number): number => {
    const yearStats = salesStats[year] || {};
    return Object.values(yearStats).reduce((sum, val) => sum + val, 0);
  };

  // Vérifier si un mois a des données
  const hasMonthData = (year: number, month: number): boolean => {
    return (salesStats[year]?.[month] || 0) > 0;
  };

  const handleMonthToggle = (month: number) => {
    if (selectedMonths.includes(month)) {
      setSelectedMonths(selectedMonths.filter(m => m !== month));
    } else {
      setSelectedMonths([...selectedMonths, month]);
    }
  };

  const handleSelectAllMonths = () => {
    if (selectedMonths.length === 12) {
      setSelectedMonths([]);
    } else {
      setSelectedMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    }
  };

  const handleSelectOnlyWithData = () => {
    const monthsWithData = Array.from(availableMonths);
    setSelectedMonths(monthsWithData);
    if (monthsWithData.length === 0) {
      addNotification('info', 'Aucune donnée trouvée pour cette année');
    } else {
      addNotification('info', `${monthsWithData.length} mois sélectionnés avec données`);
    }
  };

  const yearTotal = getYearTotal(selectedYear);
  const hasAnyData = yearTotal > 0;

  return (
    <div className="min-h-full bg-gray-50/50">
      <div className="bg-white border-b border-gray-200">
        <div className="px-4 lg:px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>
          <p className="text-sm text-gray-500 mt-0.5">Configurez vos préférences et gérez les données</p>
        </div>
      </div>

      <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-6">
        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
              <Bell className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Notifications</h3>
              <p className="text-sm text-gray-500">Gérez vos préférences de notifications</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-gray-700">Seuil d'alerte (%)</p>
                <p className="text-xs text-gray-500">Alerte lorsque la performance descend en dessous</p>
              </div>
              <div className="flex items-center gap-2">
                <input type="range" min="50" max="100" value={alertThreshold}
                  onChange={(e) => setAlertThreshold(Number(e.target.value))} className="w-24 accent-blue-600" />
                <span className="text-sm font-semibold text-gray-700 w-10 text-right">{alertThreshold}%</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Data & Storage */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                <Database className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">Gestion des données</h3>
                <p className="text-sm text-gray-500">Supprimez les données directement de la base</p>
              </div>
            </div>
            <button
              onClick={loadRealStats}
              disabled={loadingStats}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-200 transition-colors disabled:opacity-50"
              title="Actualiser les statistiques"
            >
              {loadingStats ? (
                <Loader className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Actualiser
            </button>
          </div>

          {/* Statistiques des données réelles */}
          <div className="mb-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">📊 Données actuelles (Base de données)</h4>
            
            {loadingStats ? (
              <div className="flex justify-center py-8">
                <Loader className="w-6 h-6 animate-spin text-blue-500" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-4 flex-wrap">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    {yearsWithData.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                    {yearsWithData.length === 0 && (
                      <option value={selectedYear}>{selectedYear}</option>
                    )}
                  </select>
                  <span className="text-sm text-gray-500">
                    Total: <strong className={`${hasAnyData ? 'text-blue-600' : 'text-gray-400'}`}>
                      {yearTotal}
                    </strong> enregistrements
                  </span>
                  {!hasAnyData && yearsWithData.length === 0 && (
                    <span className="text-xs text-amber-600 ml-2">(aucune donnée dans la base)</span>
                  )}
                </div>
                
                <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-sm">
                  {monthNames.map((name, idx) => {
                    const month = idx + 1;
                    const hasData = hasMonthData(selectedYear, month);
                    const count = salesStats[selectedYear]?.[month] || 0;
                    return (
                      <div key={month} className={`p-2 rounded-lg text-center ${hasData ? 'bg-blue-50 border border-blue-200' : 'bg-gray-100'}`}>
                        <p className="text-xs text-gray-500">{name.substring(0, 3)}</p>
                        <p className={`text-sm font-semibold ${hasData ? 'text-blue-600' : 'text-gray-400'}`}>
                          {hasData ? count : '-'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Section suppression */}
          <div className="py-3 space-y-3">
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Supprimer des données</p>
              <p className="text-xs text-gray-500">Sélectionnez les mois à supprimer de la base de données</p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-700">Mois à supprimer ({selectedYear})</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleSelectAllMonths}
                    disabled={!hasAnyData}
                    className={`text-xs px-2 py-1 rounded ${hasAnyData ? 'text-blue-600 hover:text-blue-800 hover:bg-blue-50' : 'text-gray-400 cursor-not-allowed'}`}
                  >
                    Tout
                  </button>
                  <button
                    onClick={handleSelectOnlyWithData}
                    disabled={!hasAnyData}
                    className={`text-xs px-2 py-1 rounded ${hasAnyData ? 'text-green-600 hover:text-green-800 hover:bg-green-50' : 'text-gray-400 cursor-not-allowed'}`}
                  >
                    Uniquement avec données
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {monthNames.map((name, idx) => {
                  const month = idx + 1;
                  const hasData = hasMonthData(selectedYear, month);
                  const isSelected = selectedMonths.includes(month);
                  const count = salesStats[selectedYear]?.[month] || 0;
                  return (
                    <label
                      key={month}
                      className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                        hasData ? 'hover:bg-blue-50' : 'opacity-50 cursor-not-allowed bg-gray-50'
                      } ${isSelected ? 'bg-blue-100 border border-blue-300' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={!hasData}
                        onChange={() => handleMonthToggle(month)}
                        className="w-4 h-4"
                      />
                      <span className={`text-sm ${!hasData ? 'text-gray-400' : 'text-gray-700'}`}>
                        {name}
                      </span>
                      {!hasData && (
                        <span className="text-xs text-gray-400 ml-auto">(aucune)</span>
                      )}
                      {hasData && count > 0 && (
                        <span className="text-xs text-blue-500 ml-auto">{count}</span>
                      )}
                    </label>
                  );
                })}
              </div>

              {availableMonths.size === 0 && !loadingStats && yearsWithData.length > 0 && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-700">
                    ⚠️ Aucune donnée trouvée pour l'année {selectedYear}
                  </p>
                </div>
              )}

              {yearsWithData.length === 0 && !loadingStats && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-700">
                    📭 La base de données est vide. Uploadez un fichier Excel pour commencer.
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowConfirmReset(true)}
              disabled={resetting || selectedMonths.length === 0}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-50 text-red-700 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors border border-red-200 disabled:opacity-50 w-full justify-center"
            >
              {resetting ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              {resetting ? 'Suppression en cours...' : `🗑️ Supprimer ${selectedMonths.length > 0 ? `${selectedMonths.length} mois de ${selectedYear}` : 'sélection'}`}
            </button>
            
            <div className="flex items-center gap-2 mt-2">
              <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />
              <p className="text-xs text-gray-500">
                Cette action supprime définitivement les ventes des mois sélectionnés de la base de données.
                <strong className="text-red-600 block mt-1">⚠️ Action irréversible !</strong>
              </p>
            </div>
          </div>
        </motion.div>

        {/* Save Button pour les préférences */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="flex justify-end">
          <button onClick={handleSave}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium transition-all shadow-sm ${
              saved ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}>
            {saved ? (<><Check className="w-4 h-4" /> Sauvegardé !</>) : (<><Save className="w-4 h-4" /> Sauvegarder</>)}
          </button>
        </motion.div>
      </div>

      {/* Modal de confirmation */}
      {showConfirmReset && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Confirmer la suppression</h3>
            </div>
            
            <p className="text-sm text-gray-600 mb-4">
              Cette action est <strong className="text-red-600">irréversible</strong>. Elle supprimera définitivement :
            </p>
            <ul className="list-disc list-inside text-sm text-gray-600 mb-6 space-y-1">
              <li>Toutes les ventes des mois sélectionnés de {selectedYear}</li>
              <li>Les enregistrements de la base de données MongoDB</li>
            </ul>
            
            {selectedMonths.length > 0 && (
              <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-700">
                  📅 Mois sélectionnés: <strong>{selectedMonths.map(m => monthNames[m-1]).join(', ')}</strong>
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  💡 Seuls les mois avec des données existantes seront supprimés.
                </p>
              </div>
            )}
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmReset(false)}
                className="flex-1 py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleReset}
                disabled={resetting}
                className="flex-1 py-2.5 px-4 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {resetting ? (
                  <Loader className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                Supprimer définitivement
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}