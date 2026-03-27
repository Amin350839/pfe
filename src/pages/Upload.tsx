import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UploadCloud, File, CheckCircle, X, Clock, FileSpreadsheet,
  HardDrive, AlertCircle, AlertTriangle, Download, Table,
  CheckCheck, XCircle, ChevronDown, ChevronUp,
} from 'lucide-react';
import api from '../utils/api';
import type { UploadSession, UploadWarning } from '../types';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';

interface ProcessedProductData {
  name: string;
  values: Record<string, number>;
}

interface ProcessedCategoryData {
  categoryName: string;
  products: ProcessedProductData[];
}

interface ProcessedMonthData {
  month: string;
  categories: ProcessedCategoryData[];
  dates: string[];
}

interface ProcessResult {
  totalRecords: number;
  startDate: string;
  endDate: string;
  warnings: UploadWarning[];
  unknownProducts: string[];
  matchedProducts: string[];
  structuredData?: ProcessedMonthData[];
}

// ==========================================
// FONCTION DE SYNCHRONISATION AUTOMATIQUE
// ==========================================
async function syncMonthToLocal(year: number, month: number, token: string): Promise<boolean> {
  console.log(`🔄 Synchronisation automatique de ${month}/${year} vers localStorage...`);
  
  try {
    const headers = { 'Authorization': `Bearer ${token}` };
    
    // Récupérer les données du mois
    const salesRes = await fetch(`/api/daily-sales?year=${year}&month=${month}`, { headers });
    if (!salesRes.ok) throw new Error(`HTTP ${salesRes.status}`);
    const sales = await salesRes.json();
    
    if (sales.length === 0) {
      console.log(`📭 Aucune donnée à synchroniser pour ${month}/${year}`);
      return false;
    }
    
    // Récupérer les catégories et sous-catégories
    const [catsRes, subsRes] = await Promise.all([
      fetch('/api/categories', { headers }),
      fetch('/api/subcategories', { headers })
    ]);
    const categories = await catsRes.json();
    const subCategories = await subsRes.json();
    
    // Récupérer les sessions d'upload
    const sessionsRes = await fetch('/api/upload/sessions', { headers });
    const uploadSessions = await sessionsRes.json();
    
    // Lire et mettre à jour localStorage
    let store: any = {};
    try {
      store = JSON.parse(localStorage.getItem('salespulse_store_v2') || '{}');
    } catch (e) {
      store = {};
    }
    
    const monthStr = String(month).padStart(2, '0');
    
    // Supprimer les anciennes données du mois
    store.dailySales = (store.dailySales || []).filter((s: any) => !s.saleDate.startsWith(`${year}-${monthStr}`));
    
    // Ajouter les nouvelles données
    store.dailySales.push(...sales);
    store.categories = categories;
    store.subCategories = subCategories;
    store.uploadSessions = uploadSessions;
    
    localStorage.setItem('salespulse_store_v2', JSON.stringify(store));
    
    console.log(`✅ Synchronisation réussie: ${sales.length} enregistrements pour ${month}/${year}`);
    return true;
    
  } catch (error) {
    console.error('❌ Erreur de synchronisation:', error);
    return false;
  }
}

// ==========================================
// COMPOSANT PRINCIPAL
// ==========================================
export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [showFormatGuide, setShowFormatGuide] = useState(false);
  const [uploadHistory, setUploadHistory] = useState<UploadSession[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const { addNotification } = useNotification();
  const { user, token } = useAuth();

  // Fetch upload history from MongoDB
  const fetchSessions = useCallback(async () => {
    if (!token) return;
    try {
      const sessions = await api.getUploadSessions();
      setUploadHistory(sessions);
    } catch (err) {
      console.error('Failed to fetch upload sessions:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.name.endsWith('.xlsx') || droppedFile.name.endsWith('.xls'))) {
      setFile(droppedFile);
      setResult(null);
    } else {
      addNotification('error', 'Format de fichier non supporté. Utilisez .xlsx ou .xls');
    }
  }, [addNotification]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file || !user || !token) return;
    setUploading(true);
    setSyncStatus('idle');
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 85) { clearInterval(interval); return 85; }
        return prev + Math.random() * 12 + 3;
      });
    }, 150);

    try {
      // Send the file to the backend API
      const processResult = await api.uploadFile(file);

      clearInterval(interval);
      setProgress(100);

      setResult({
        totalRecords: processResult.recordsAdded,
        startDate: processResult.session.dateRangeStart,
        endDate: processResult.session.dateRangeEnd,
        warnings: processResult.warnings,
        unknownProducts: processResult.unknownProducts,
        matchedProducts: processResult.matchedProducts,
        structuredData: processResult.structuredData,
      });

      setUploading(false);
      setFile(null);
      
      // Récupérer l'année et le mois à partir de la date de début
      const startDate = processResult.session.dateRangeStart;
      if (startDate && startDate.length >= 7) {
        const [year, month] = startDate.split('-').map(Number);
        
        if (processResult.recordsAdded > 0) {
          // Afficher une notification de synchronisation en cours
          setSyncStatus('syncing');
          addNotification('info', `🔄 Synchronisation des données vers le tableau de bord...`);
          
          // Synchroniser automatiquement avec localStorage
          const synced = await syncMonthToLocal(year, month, token);
          
          if (synced) {
            setSyncStatus('success');
            addNotification('success', `✓ Données synchronisées avec le tableau de bord !`);
            
            // Recharger l'historique des uploads
            await fetchSessions();
            
            // Rafraîchir la page après un court délai pour afficher les données
            setTimeout(() => {
              addNotification('info', '🔄 Rafraîchissement de la page...');
              window.location.reload();
            }, 1500);
          } else {
            setSyncStatus('error');
            addNotification('warning', '⚠️ Synchronisation partielle. Rafraîchissez manuellement la page.');
          }
        } else if (processResult.warnings.length > 0) {
          // Même si aucun enregistrement n'a été ajouté, on peut synchroniser quand même
          const synced = await syncMonthToLocal(year, month, token);
          if (synced) {
            addNotification('info', '🔄 Données synchronisées avec le tableau de bord');
            setTimeout(() => window.location.reload(), 1000);
          }
        }
      }

      // Notifications de résultat
      if (processResult.recordsAdded > 0) {
        addNotification('success', `✓ ${processResult.recordsAdded} lignes ajoutées, Période: ${processResult.session.dateRangeStart} → ${processResult.session.dateRangeEnd}`);
      } else {
        addNotification('warning', 'Aucun nouvel enregistrement ajouté (données peut-être déjà existantes)');
      }

      if (processResult.warnings.length > 0) {
        addNotification('warning', `${processResult.warnings.length} avertissement(s) détecté(s)`);
      }
      
    } catch (error) {
      clearInterval(interval);
      setUploading(false);
      setProgress(0);
      setSyncStatus('error');
      console.error('Upload error:', error);
      addNotification('error', `Erreur de traitement: ${error instanceof Error ? error.message : 'Fichier invalide'}`);
    }
  };

  const handleDownloadSample = async () => {
    try {
      await api.downloadSampleExcel();
      addNotification('success', 'Fichier exemple téléchargé avec succès!');
    } catch (err) {
      console.error('Download error:', err);
      addNotification('error', 'Erreur lors de la génération du fichier exemple');
    }
  };

  const statusColor: Record<UploadSession['status'], string> = {
    completed: 'text-emerald-600 bg-emerald-50',
    error: 'text-red-600 bg-red-50',
    processing: 'text-blue-600 bg-blue-50',
    pending: 'text-gray-600 bg-gray-50',
  };

  const statusIcon: Record<UploadSession['status'], typeof CheckCircle> = {
    completed: CheckCircle,
    error: AlertCircle,
    processing: Clock,
    pending: Clock,
  };

  const statusLabel: Record<UploadSession['status'], string> = {
    completed: 'Réussi',
    error: 'Erreur',
    processing: 'En cours',
    pending: 'En attente',
  };

  // Afficher l'indicateur de synchronisation si nécessaire
  const renderSyncStatus = () => {
    if (syncStatus === 'syncing') {
      return (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-blue-700">Synchronisation avec le tableau de bord...</span>
        </div>
      );
    }
    if (syncStatus === 'success') {
      return (
        <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-emerald-500" />
          <span className="text-sm text-emerald-700">Synchronisation réussie ! Rafraîchissement en cours...</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-full bg-gray-50/50">
      <div className="bg-white border-b border-gray-200">
        <div className="px-4 lg:px-6 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Upload de Fichier</h1>
              <p className="text-sm text-gray-500 mt-0.5">Importez vos fichiers Excel de ventes quotidiennes</p>
            </div>
            <button onClick={handleDownloadSample}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors shadow-sm">
              <Download className="w-4 h-4" /> Télécharger Exemple Excel
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Upload Section */}
          <div className="lg:col-span-3 space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Nouveau Fichier</h2>

              <div
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300
                  ${dragOver ? 'border-blue-500 bg-blue-50/50 scale-[1.02]' : ''}
                  ${file ? 'border-emerald-300 bg-emerald-50/30' : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'}`}
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <input id="file-input" type="file" accept=".xlsx,.xls" onChange={handleFileSelect} className="hidden" />

                {!file ? (
                  <div>
                    <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <UploadCloud className="w-10 h-10 text-blue-400" />
                    </div>
                    <p className="text-gray-700 font-medium mb-1">
                      {dragOver ? 'Déposez le fichier ici...' : 'Glissez et déposez votre fichier Excel'}
                    </p>
                    <p className="text-sm text-gray-500">ou cliquez pour parcourir</p>
                    <div className="flex items-center justify-center gap-4 mt-5">
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <FileSpreadsheet className="w-3.5 h-3.5" /> .xlsx, .xls
                      </span>
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <HardDrive className="w-3.5 h-3.5" /> Max 10MB
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="w-20 h-20 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="w-10 h-10 text-emerald-500" />
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <File className="w-4 h-4 text-emerald-600" />
                      <span className="text-gray-700 font-medium">{file.name}</span>
                      <button onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}
                        className="ml-1 text-gray-400 hover:text-red-500 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                )}
              </div>

              {uploading && (
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      {progress < 90 ? 'Lecture du fichier Excel...' : progress < 100 ? 'Traitement des données...' : 'Terminé!'}
                    </span>
                    <span className="text-sm font-semibold text-blue-600">{Math.min(Math.round(progress), 100)}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(progress, 100)}%` }}
                      className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full" />
                  </div>
                </div>
              )}

              {renderSyncStatus()}

              <button onClick={handleUpload} disabled={!file || uploading}
                className={`w-full mt-6 py-3 px-4 rounded-xl font-medium transition-all text-sm
                  ${file && !uploading
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-600/25'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
                {uploading ? 'Traitement...' : 'Uploader et Traiter'}
              </button>

              {/* Results */}
              <AnimatePresence>
                {result && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }} className="mt-6 space-y-3">
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="font-medium text-emerald-800 text-sm">Upload traité!</p>
                          <div className="mt-2 space-y-1 text-xs text-emerald-700">
                            <p>📊 {result.totalRecords} enregistrements ajoutés</p>
                            <p>📅 Période: {result.startDate} → {result.endDate}</p>
                          </div>
                          {result.totalRecords > 0 && (
                            <div className="mt-3 p-2 bg-emerald-100/50 rounded-lg">
                              <p className="text-xs text-emerald-800">
                                💡 <strong>Pour voir les résultats:</strong> La page va se rafraîchir automatiquement pour afficher les données dans le Tableau de Bord.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Matched Products */}
                    {result.matchedProducts.length > 0 && (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                        <div className="flex items-start gap-3">
                          <CheckCheck className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium text-blue-800 text-sm">Produits reconnus ({result.matchedProducts.length})</p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {result.matchedProducts.slice(0, 10).map((p, i) => (
                                <span key={i} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{p}</span>
                              ))}
                              {result.matchedProducts.length > 10 && (
                                <span className="text-xs text-blue-500">+{result.matchedProducts.length - 10} autres</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Unknown Products */}
                    {result.unknownProducts.length > 0 && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                        <div className="flex items-start gap-3">
                          <XCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium text-red-800 text-sm">
                              Produits non reconnus ({result.unknownProducts.length})
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {result.unknownProducts.slice(0, 8).map((p, i) => (
                                <span key={i} className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">{p}</span>
                              ))}
                            </div>
                            <p className="text-xs text-red-600 mt-2">
                              💡 Ajoutez ces produits comme sous-catégories dans la page Catégories avec les bons mots-clés
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Warnings */}
                    {result.warnings.length > 0 && (
                      <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium text-orange-800 text-sm">Avertissements</p>
                            <ul className="mt-2 space-y-1 text-xs text-orange-700">
                              {result.warnings.slice(0, 5).map((w, i) => (
                                <li key={i}>• {w.message}</li>
                              ))}
                              {result.warnings.length > 5 && (
                                <li className="text-orange-500">...et {result.warnings.length - 5} autres avertissements</li>
                              )}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Format Guide */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <button
                onClick={() => setShowFormatGuide(!showFormatGuide)}
                className="w-full flex items-center justify-between bg-white rounded-2xl shadow-sm p-5 border border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                    <Table className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-gray-800">📋 Structure du Fichier Excel</h3>
                    <p className="text-sm text-gray-500">Voir le format exact attendu</p>
                  </div>
                </div>
                {showFormatGuide ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </button>

              <AnimatePresence>
                {showFormatGuide && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-white rounded-b-2xl shadow-sm border border-t-0 border-gray-100 p-6 space-y-6">
                      <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                        <h5 className="text-sm font-semibold text-blue-800 mb-2">📅 Format des dates acceptés</h5>
                        <ul className="text-xs text-blue-700 space-y-1">
                          <li>• <strong>DD/MM</strong> (ex: 01/04) → sera interprété comme avril 2026</li>
                          <li>• <strong>DD-MM</strong> (ex: 01-04)</li>
                          <li>• <strong>DD-Month</strong> (ex: 1-Apr, 2-Avril, 3-Avril)</li>
                          <li>• <strong>DD/MM/YYYY</strong> (ex: 01/04/2026)</li>
                          <li>• <strong>YYYY-MM-DD</strong> (ex: 2026-04-01)</li>
                        </ul>
                      </div>
                      <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                        <h5 className="text-sm font-semibold text-emerald-800 mb-2">🔄 Synchronisation automatique</h5>
                        <ul className="text-xs text-emerald-700 space-y-1">
                          <li>• Après chaque upload réussi, les données sont automatiquement synchronisées avec le Tableau de Bord</li>
                          <li>• La page se rafraîchit automatiquement pour afficher les nouvelles données</li>
                          <li>• Vous n'avez plus besoin de synchroniser manuellement via la console</li>
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Upload History */}
          <div className="lg:col-span-2">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-semibold text-gray-800">Historique</h2>
                <span className="text-xs text-gray-500">{uploadHistory.length} fichier(s)</span>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {uploadHistory.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-8">Aucun upload</p>
                ) : (
                  uploadHistory.map((record, idx) => {
                    const StatusIcon = statusIcon[record.status];
                    return (
                      <motion.div key={record.id} initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.08 }}
                        className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors border border-gray-100">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileSpreadsheet className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <span className="text-sm font-medium text-gray-700 truncate">{record.filename}</span>
                          </div>
                          <span className={`text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1 flex-shrink-0 ${statusColor[record.status]}`}>
                            <StatusIcon className="w-3 h-3" />
                            {statusLabel[record.status]}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(record.createdAt).toLocaleString('fr-FR')}
                          </div>
                          {record.totalRecords > 0 && <span>{record.totalRecords} lignes</span>}
                        </div>
                        {record.dateRangeStart && (
                          <div className="mt-1.5 text-xs text-gray-400">
                            Période: {record.dateRangeStart} → {record.dateRangeEnd}
                          </div>
                        )}
                        {record.warnings.length > 0 && (
                          <div className="mt-2 flex items-center gap-1 text-xs text-orange-600">
                            <AlertTriangle className="w-3 h-3" />
                            {record.warnings.length} avertissement(s)
                          </div>
                        )}
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}