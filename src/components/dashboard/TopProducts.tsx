import { motion } from 'framer-motion';
import { Award, Package } from 'lucide-react';
import type { TopProduct } from '../../types';

interface Props {
  products: TopProduct[];
}

export default function TopProducts({ products }: Props) {
  const maxSold = Math.max(...products.map(p => p.totalSold), 1);

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-gray-700" />
          <h3 className="text-lg font-semibold text-gray-800">Top Produits</h3>
        </div>
      </div>

      <div className="space-y-4">
        {products.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">Aucune donnée disponible</p>
        ) : (
          products.map((product, index) => {
            const pct = (product.totalSold / maxSold) * 100;
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : null;

            return (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2.5">
                    {medal ? (
                      <span className="text-lg">{medal}</span>
                    ) : (
                      <Package className="w-4 h-4 text-gray-400" />
                    )}
                    <div>
                      <span className="text-sm font-medium text-gray-700">{product.name}</span>
                      <span className="text-xs text-gray-400 ml-2">{product.categoryName}</span>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-gray-800">{product.totalSold}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, delay: 0.3 + index * 0.1 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: product.color }}
                  />
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
