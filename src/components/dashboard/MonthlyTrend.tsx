import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

interface Props {
  data: { month: string; total: number; target: number }[];
}

export default function MonthlyTrend({ data }: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-gray-700" />
          <h3 className="text-lg font-semibold text-gray-800">Tendance Mensuelle</h3>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              background: 'white', border: 'none', borderRadius: '12px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.1)', padding: '12px 16px',
            }}
          />
          <Bar dataKey="total" name="Réalisé" radius={[6, 6, 0, 0]} barSize={32}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.total >= entry.target * 0.8 ? '#3B82F6' : '#F97316'}
                opacity={index === data.length - 1 ? 1 : 0.7}
              />
            ))}
          </Bar>
          <Bar dataKey="target" name="Objectif" radius={[6, 6, 0, 0]} barSize={32} fill="#E5E7EB" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
