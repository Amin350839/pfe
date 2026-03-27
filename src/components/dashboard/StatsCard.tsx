import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Wifi,
  Cpu,
  Usb,
  BarChart3,
  Smartphone,
  CreditCard,
  Network,
  Satellite,
  Database,
  Wrench
} from 'lucide-react';
import type { CategoryPerformance } from '../../types';

const colorMap: Record<string, { bg: string; text: string; ring: string }> = {
  '#3B82F6': { bg: 'bg-blue-50', text: 'text-blue-500', ring: 'ring-blue-200' },
  '#F97316': { bg: 'bg-orange-50', text: 'text-orange-500', ring: 'ring-orange-200' },
  '#10B981': { bg: 'bg-emerald-50', text: 'text-emerald-500', ring: 'ring-emerald-200' },
  '#8B5CF6': { bg: 'bg-purple-50', text: 'text-purple-500', ring: 'ring-purple-200' },
  '#EF4444': { bg: 'bg-red-50', text: 'text-red-500', ring: 'ring-red-200' },
  '#EC4899': { bg: 'bg-pink-50', text: 'text-pink-500', ring: 'ring-pink-200' },
  '#14B8A6': { bg: 'bg-teal-50', text: 'text-teal-500', ring: 'ring-teal-200' },
  '#F59E0B': { bg: 'bg-amber-50', text: 'text-amber-500', ring: 'ring-amber-200' },
  '#06B6D4': { bg: 'bg-cyan-50', text: 'text-cyan-500', ring: 'ring-cyan-200' },
  '#84CC16': { bg: 'bg-lime-50', text: 'text-lime-500', ring: 'ring-lime-200' },
  '#A855F7': { bg: 'bg-violet-50', text: 'text-violet-500', ring: 'ring-violet-200' },
  '#EAB308': { bg: 'bg-yellow-50', text: 'text-yellow-500', ring: 'ring-yellow-200' },
  '#6366F1': { bg: 'bg-indigo-50', text: 'text-indigo-500', ring: 'ring-indigo-200' },
};

const iconMap: Record<string, typeof Wifi> = {
  usb: Usb,
  wifi: Wifi,
  router: Cpu,
  chart: BarChart3,
  smartphone: Smartphone,
  creditcard: CreditCard,
  network: Network,
  satellite: Satellite,
  database: Database,
  wrench: Wrench,
};

interface Props {
  perf: CategoryPerformance;
  delay?: number;
}

export default function StatsCard({ perf, delay = 0 }: Props) {
  const colors = colorMap[perf.color] || colorMap['#3B82F6'];
  const IconComp = iconMap[perf.icon] || BarChart3;
  const percentage = perf.completionRate;

  const progressColor =
    percentage >= 80 ? 'bg-emerald-500' : percentage >= 50 ? 'bg-orange-500' : 'bg-red-500';

  const trendData = perf.trend === 'up' ? { text: '+12%', color: 'text-emerald-600', bg: 'bg-emerald-50' }
    : perf.trend === 'down' ? { text: '-5%', color: 'text-red-600', bg: 'bg-red-50' }
    : { text: '0%', color: 'text-gray-500', bg: 'bg-gray-50' };

  const TrendIcon = perf.trend === 'up' ? TrendingUp : perf.trend === 'down' ? TrendingDown : Minus;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -4 }}
      className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 hover:shadow-xl hover:border-gray-200 transition-all duration-300 group"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${colors.bg} ring-1 ${colors.ring} group-hover:scale-110 transition-transform`}>
          <IconComp className={`w-5 h-5 ${colors.text}`} />
        </div>
        <span className={`flex items-center gap-0.5 text-xs font-medium ${trendData.color} ${trendData.bg} px-2 py-1 rounded-full`}>
          <TrendIcon className="w-3 h-3" /> {trendData.text}
        </span>
      </div>

      <p className="text-sm font-medium text-gray-500 mb-1">{perf.name}</p>

      <div className="flex items-baseline gap-1.5 mb-4">
        <span className="text-3xl font-bold text-gray-900">{perf.totalSold}</span>
        <span className="text-sm text-gray-400 font-medium">/ {perf.objective ?? 'N/A'}</span>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-gray-500">Progression</span>
          <span className={`text-xs font-bold ${
            percentage >= 80 ? 'text-emerald-600' : percentage >= 50 ? 'text-orange-600' : 'text-red-600'
          }`}>
            {percentage.toFixed(1)}%
          </span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(percentage, 100)}%` }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: delay + 0.2 }}
            className={`h-full rounded-full ${progressColor}`}
          />
        </div>
      </div>
    </motion.div>
  );
}