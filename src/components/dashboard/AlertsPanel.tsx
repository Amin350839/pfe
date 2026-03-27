import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, AlertCircle, Info, CheckCircle, Bell, X } from 'lucide-react';
import type { UploadWarning } from '../../types';

const typeConfig: Record<string, { icon: typeof AlertTriangle; color: string; bg: string; border: string }> = {
  MISSING_DAYS: { icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-200' },
  DUPLICATE_DAYS: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-200' },
  OVERLAP_WITH_EXISTING: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-200' },
  UNKNOWN_PRODUCT: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-200' },
};

interface Props {
  alerts: UploadWarning[];
}

export default function AlertsPanel({ alerts }: Props) {
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<number>>(new Set());

  const handleDismissAlert = (index: number) => {
    const newDismissed = new Set(dismissedAlerts);
    newDismissed.add(index);
    setDismissedAlerts(newDismissed);
  };

  const visibleAlerts = alerts.filter((_, index) => !dismissedAlerts.has(index));
  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 h-full">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-gray-700" />
          <h3 className="text-lg font-semibold text-gray-800">Alertes</h3>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
          visibleAlerts.length > 0 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
        }`}>
          {visibleAlerts.length}
        </span>
      </div>

      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
        {visibleAlerts.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-emerald-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">Aucune alerte active</p>
          </div>
        ) : (
          visibleAlerts.map((alert, index) => {
            const originalIndex = alerts.findIndex(a => a === alert);
            const config = typeConfig[alert.type] || typeConfig.MISSING_DAYS;
            const Icon = config.icon;
            return (
              <motion.div
                key={originalIndex}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: index * 0.1 }}
                className={`flex items-start gap-3 p-3 rounded-xl ${config.bg} border ${config.border}`}
              >
                <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${config.color}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700 leading-snug">{alert.message}</p>
                  {alert.dates && alert.dates.length > 0 && (
                    <p className="text-xs text-gray-400 mt-1">
                      {alert.dates.slice(0, 5).join(', ')}{alert.dates.length > 5 ? '...' : ''}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleDismissAlert(originalIndex)}
                  className="flex-shrink-0 p-1 hover:bg-gray-200 hover:bg-opacity-50 rounded-lg transition-colors"
                  title="Fermer cette alerte"
                >
                  <X className="w-4 h-4 text-gray-500 hover:text-gray-700" />
                </button>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
