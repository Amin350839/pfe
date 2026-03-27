import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { DailyTrendPoint } from '../../types';
// Supprimer l'import de CategoryStore car non utilisé
// import { CategoryStore } from '../../store';

interface Props {
  data: DailyTrendPoint[];
  year: number;
  month: number;
}

// Mapping pour fusionner les catégories similaires
const categoryMapping: Record<string, string> = {
  'Clé': 'CLE',
  'CLE': 'CLE',
  'BOX4G': 'BOX',
  'BOX': 'BOX',
  'MODEM': 'MODEM',
  'Carte': 'Carte',
  'Forfait': 'Forfait',
  'Abonnement': 'Abonnement',
  'Pack': 'Pack',
  'Antenne': 'Antenne',
  'Répéteur': 'Répéteur',
  'Portabilité': 'Portabilité',
  'Frais': 'Frais',
  'GEPON': 'GEPON',
  'VDSL': 'VDSL',
};

// Ordre d'affichage souhaité
const categoryOrder = [
  'CLE',
  'BOX', 
  'MODEM',
  'Carte',
  'Forfait',
  'Abonnement',
  'Pack',
  'Antenne',
  'Répéteur',
  'Portabilité',
  'Frais',
  'GEPON',
  'VDSL'
];

// Couleurs pour chaque catégorie (après fusion)
const categoryColors: Record<string, string> = {
  'CLE': '#3B82F6',
  'BOX': '#F97316',
  'MODEM': '#10B981',
  'Carte': '#8B5CF6',
  'Forfait': '#EC4899',
  'Abonnement': '#14B8A6',
  'Pack': '#F59E0B',
  'Antenne': '#EF4444',
  'Répéteur': '#06B6D4',
  'Portabilité': '#84CC16',
  'Frais': '#A855F7',
  'GEPON': '#EAB308',
  'VDSL': '#6366F1'
};

export default function PerformanceChart({ data, year, month }: Props) {
  const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  // Fusionner les données par catégorie
  const aggregatedData = data.map(point => {
    const aggregatedPoint: Record<string, any> = { date: point.date };
    
    // Pour chaque catégorie, additionner toutes les sous-catégories qui y correspondent
    for (const [key, value] of Object.entries(point)) {
      if (key === 'date') continue;
      
      const mappedCategory = categoryMapping[key] || key;
      aggregatedPoint[mappedCategory] = (aggregatedPoint[mappedCategory] || 0) + (value as number);
    }
    
    return aggregatedPoint;
  });

  // Récupérer les catégories uniques présentes dans les données
  const categoriesPresent = new Set<string>();
  for (const point of aggregatedData) {
    for (const key of Object.keys(point)) {
      if (key !== 'date') {
        categoriesPresent.add(key);
      }
    }
  }

  // Filtrer et ordonner les catégories
  const orderedCategories = categoryOrder.filter(cat => categoriesPresent.has(cat));
  
  // Ajouter les catégories non listées dans l'ordre à la fin
  const otherCategories = Array.from(categoriesPresent).filter(cat => !categoryOrder.includes(cat));
  const finalCategories = [...orderedCategories, ...otherCategories];

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">Performance Journalière</h3>
          <p className="text-sm text-gray-500 mt-0.5">Ventes par catégorie — {monthNames[month - 1]} {year}</p>
        </div>
        <div className="flex flex-wrap gap-4 text-xs">
          {finalCategories.map(cat => (
            <span key={cat} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: categoryColors[cat] || '#888' }} />
              {cat}
            </span>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <AreaChart data={aggregatedData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <defs>
            {finalCategories.map(cat => (
              <linearGradient key={cat} id={`color-${cat.replace(/\s/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={categoryColors[cat] || '#888'} stopOpacity={0.15} />
                <stop offset="95%" stopColor={categoryColors[cat] || '#888'} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 11, fill: '#9ca3af' }} 
            axisLine={false} 
            tickLine={false} 
            interval={Math.floor(aggregatedData.length / 10)}
          />
          <YAxis 
            tick={{ fontSize: 11, fill: '#9ca3af' }} 
            axisLine={false} 
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: 'white', 
              border: 'none', 
              borderRadius: '12px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.1)', 
              padding: '12px 16px',
            }}
            labelStyle={{ fontWeight: 600, marginBottom: '4px' }}
          />
          <Legend 
            verticalAlign="bottom" 
            height={36}
            formatter={(value) => <span className="text-xs text-gray-600">{value}</span>}
          />
          {finalCategories.map(cat => (
            <Area
              key={cat}
              type="monotone"
              dataKey={cat}
              stroke={categoryColors[cat] || '#888'}
              strokeWidth={2.5}
              fill={`url(#color-${cat.replace(/\s/g, '')})`}
              name={cat}
              dot={false}
              activeDot={{ r: 5, strokeWidth: 2 }}
              stackId="1"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}