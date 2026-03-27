import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Database as DatabaseIcon,
  Table2,
  Search,
  RefreshCw,
  Eye,
  Hash,
  Tag,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Layers,
  Upload,
  Target,
  ShoppingCart,
  Users,
  X,
  Code,
  Copy,
  Check,
  Filter,
  Download,
} from 'lucide-react';
import {
  UserStore,
  CategoryStore,
  SubCategoryStore,
  ObjectiveStore,
  DailySalesStore,
  UploadSessionStore,
} from '../store';
import * as XLSX from 'xlsx';

// ==========================================
// Table definitions — mirrors DB schema
// ==========================================

interface TableDef {
  name: string;
  displayName: string;
  icon: typeof DatabaseIcon;
  color: string;
  description: string;
  sqlCreate: string;
  getData: () => Record<string, unknown>[];
  columns: ColumnDef[];
}

interface ColumnDef {
  key: string;
  label: string;
  type: 'PK' | 'FK' | 'VARCHAR' | 'TEXT' | 'INTEGER' | 'BOOLEAN' | 'TIMESTAMP' | 'JSON' | 'DATE';
  isPK?: boolean;
  isFK?: boolean;
  fkRef?: string;
  width?: string;
}

const TABLE_DEFS: TableDef[] = [
  {
    name: 'users',
    displayName: 'USERS',
    icon: Users,
    color: '#3B82F6',
    description: 'Table des utilisateurs avec rôles et authentification',
    sqlCreate: `CREATE TABLE users (
    id          VARCHAR(20) PRIMARY KEY,
    username    VARCHAR(50) UNIQUE NOT NULL,
    email       VARCHAR(100) UNIQUE NOT NULL,
    role        VARCHAR(20) CHECK (role IN ('admin','manager','viewer')),
    is_active   BOOLEAN DEFAULT 1,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`,
    getData: () => UserStore.getAll().map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      is_active: u.isActive,
      created_at: u.createdAt,
      updated_at: u.updatedAt,
    })),
    columns: [
      { key: 'id', label: 'id', type: 'PK', isPK: true, width: 'w-24' },
      { key: 'username', label: 'username', type: 'VARCHAR', width: 'w-32' },
      { key: 'email', label: 'email', type: 'VARCHAR', width: 'w-48' },
      { key: 'role', label: 'role', type: 'VARCHAR', width: 'w-24' },
      { key: 'is_active', label: 'is_active', type: 'BOOLEAN', width: 'w-20' },
      { key: 'created_at', label: 'created_at', type: 'TIMESTAMP', width: 'w-44' },
      { key: 'updated_at', label: 'updated_at', type: 'TIMESTAMP', width: 'w-44' },
    ],
  },
  {
    name: 'categories',
    displayName: 'CATEGORIES',
    icon: Layers,
    color: '#10B981',
    description: 'Catégories de produits (CLE, BOX, MODEM...)',
    sqlCreate: `CREATE TABLE categories (
    id            VARCHAR(20) PRIMARY KEY,
    name          VARCHAR(100) UNIQUE NOT NULL,
    description   TEXT,
    color         VARCHAR(7) DEFAULT '#0066CC',
    icon          VARCHAR(50) DEFAULT 'box',
    display_order INTEGER DEFAULT 0,
    is_active     BOOLEAN DEFAULT 1,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`,
    getData: () => CategoryStore.getAll().map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      color: c.color,
      icon: c.icon,
      display_order: c.displayOrder,
      is_active: c.isActive,
      created_at: c.createdAt,
      updated_at: c.updatedAt,
    })),
    columns: [
      { key: 'id', label: 'id', type: 'PK', isPK: true, width: 'w-24' },
      { key: 'name', label: 'name', type: 'VARCHAR', width: 'w-28' },
      { key: 'description', label: 'description', type: 'TEXT', width: 'w-40' },
      { key: 'color', label: 'color', type: 'VARCHAR', width: 'w-24' },
      { key: 'icon', label: 'icon', type: 'VARCHAR', width: 'w-20' },
      { key: 'display_order', label: 'display_order', type: 'INTEGER', width: 'w-20' },
      { key: 'is_active', label: 'is_active', type: 'BOOLEAN', width: 'w-20' },
      { key: 'created_at', label: 'created_at', type: 'TIMESTAMP', width: 'w-44' },
      { key: 'updated_at', label: 'updated_at', type: 'TIMESTAMP', width: 'w-44' },
    ],
  },
  {
    name: 'sub_categories',
    displayName: 'SUB_CATEGORIES',
    icon: Tag,
    color: '#8B5CF6',
    description: 'Sous-catégories avec mots-clés pour le matching Excel',
    sqlCreate: `CREATE TABLE sub_categories (
    id            VARCHAR(20) PRIMARY KEY,
    category_id   VARCHAR(20) NOT NULL REFERENCES categories(id),
    name          VARCHAR(100) NOT NULL,
    code          VARCHAR(50),
    keywords      TEXT,  -- JSON array
    is_active     BOOLEAN DEFAULT 1,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(category_id, name)
);`,
    getData: () => SubCategoryStore.getAll().map(sc => ({
      id: sc.id,
      category_id: sc.categoryId,
      name: sc.name,
      code: sc.code,
      keywords: JSON.stringify(sc.keywords),
      is_active: sc.isActive,
      created_at: sc.createdAt,
      updated_at: sc.updatedAt,
    })),
    columns: [
      { key: 'id', label: 'id', type: 'PK', isPK: true, width: 'w-24' },
      { key: 'category_id', label: 'category_id', type: 'FK', isFK: true, fkRef: 'categories.id', width: 'w-24' },
      { key: 'name', label: 'name', type: 'VARCHAR', width: 'w-36' },
      { key: 'code', label: 'code', type: 'VARCHAR', width: 'w-24' },
      { key: 'keywords', label: 'keywords', type: 'JSON', width: 'w-56' },
      { key: 'is_active', label: 'is_active', type: 'BOOLEAN', width: 'w-20' },
      { key: 'created_at', label: 'created_at', type: 'TIMESTAMP', width: 'w-44' },
      { key: 'updated_at', label: 'updated_at', type: 'TIMESTAMP', width: 'w-44' },
    ],
  },
  {
    name: 'objectives',
    displayName: 'OBJECTIVES',
    icon: Target,
    color: '#F59E0B',
    description: 'Objectifs mensuels et annuels par catégorie',
    sqlCreate: `CREATE TABLE objectives (
    id              VARCHAR(20) PRIMARY KEY,
    category_id     VARCHAR(20) NOT NULL REFERENCES categories(id),
    objective_type  VARCHAR(10) CHECK (objective_type IN ('monthly','yearly')),
    year            INTEGER NOT NULL,
    month           INTEGER CHECK (month IS NULL OR (month >= 1 AND month <= 12)),
    target_value    INTEGER NOT NULL CHECK (target_value > 0),
    created_by      VARCHAR(20) REFERENCES users(id),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(category_id, objective_type, year, month)
);`,
    getData: () => ObjectiveStore.getAll().map(o => ({
      id: o.id,
      category_id: o.categoryId,
      objective_type: o.objectiveType,
      year: o.year,
      month: o.month,
      target_value: o.targetValue,
      created_by: o.createdBy,
      created_at: o.createdAt,
      updated_at: o.updatedAt,
    })),
    columns: [
      { key: 'id', label: 'id', type: 'PK', isPK: true, width: 'w-24' },
      { key: 'category_id', label: 'category_id', type: 'FK', isFK: true, fkRef: 'categories.id', width: 'w-24' },
      { key: 'objective_type', label: 'objective_type', type: 'VARCHAR', width: 'w-24' },
      { key: 'year', label: 'year', type: 'INTEGER', width: 'w-16' },
      { key: 'month', label: 'month', type: 'INTEGER', width: 'w-16' },
      { key: 'target_value', label: 'target_value', type: 'INTEGER', width: 'w-24' },
      { key: 'created_by', label: 'created_by', type: 'FK', isFK: true, fkRef: 'users.id', width: 'w-24' },
      { key: 'created_at', label: 'created_at', type: 'TIMESTAMP', width: 'w-44' },
      { key: 'updated_at', label: 'updated_at', type: 'TIMESTAMP', width: 'w-44' },
    ],
  },
  {
    name: 'upload_sessions',
    displayName: 'UPLOAD_SESSIONS',
    icon: Upload,
    color: '#EC4899',
    description: 'Historique de tous les fichiers uploadés',
    sqlCreate: `CREATE TABLE upload_sessions (
    id                VARCHAR(20) PRIMARY KEY,
    filename          VARCHAR(255) NOT NULL,
    file_hash         VARCHAR(64),
    date_range_start  DATE NOT NULL,
    date_range_end    DATE NOT NULL,
    total_records     INTEGER DEFAULT 0,
    status            VARCHAR(20) CHECK (status IN ('pending','processing','completed','error')),
    warnings          TEXT,  -- JSON array
    errors            TEXT,  -- JSON array
    uploaded_by       VARCHAR(20) REFERENCES users(id),
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`,
    getData: () => UploadSessionStore.getAll().map(s => ({
      id: s.id,
      filename: s.filename,
      file_hash: s.fileHash,
      date_range_start: s.dateRangeStart,
      date_range_end: s.dateRangeEnd,
      total_records: s.totalRecords,
      status: s.status,
      warnings: JSON.stringify(s.warnings),
      errors: JSON.stringify(s.errors),
      uploaded_by: s.uploadedBy,
      created_at: s.createdAt,
    })),
    columns: [
      { key: 'id', label: 'id', type: 'PK', isPK: true, width: 'w-24' },
      { key: 'filename', label: 'filename', type: 'VARCHAR', width: 'w-48' },
      { key: 'file_hash', label: 'file_hash', type: 'VARCHAR', width: 'w-24' },
      { key: 'date_range_start', label: 'date_range_start', type: 'DATE', width: 'w-28' },
      { key: 'date_range_end', label: 'date_range_end', type: 'DATE', width: 'w-28' },
      { key: 'total_records', label: 'total_records', type: 'INTEGER', width: 'w-24' },
      { key: 'status', label: 'status', type: 'VARCHAR', width: 'w-24' },
      { key: 'warnings', label: 'warnings', type: 'JSON', width: 'w-48' },
      { key: 'errors', label: 'errors', type: 'JSON', width: 'w-40' },
      { key: 'uploaded_by', label: 'uploaded_by', type: 'FK', isFK: true, fkRef: 'users.id', width: 'w-24' },
      { key: 'created_at', label: 'created_at', type: 'TIMESTAMP', width: 'w-44' },
    ],
  },
  {
    name: 'daily_sales',
    displayName: 'DAILY_SALES',
    icon: ShoppingCart,
    color: '#EF4444',
    description: 'Ventes journalières — table principale (CORE TABLE)',
    sqlCreate: `CREATE TABLE daily_sales (
    id                VARCHAR(20) PRIMARY KEY,
    sale_date         DATE NOT NULL,
    sub_category_id   VARCHAR(20) NOT NULL REFERENCES sub_categories(id),
    quantity_sold     INTEGER DEFAULT 0 CHECK (quantity_sold >= 0),
    upload_session_id VARCHAR(20) REFERENCES upload_sessions(id),
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(sale_date, sub_category_id)
);`,
    getData: () => DailySalesStore.getAll().map(s => ({
      id: s.id,
      sale_date: s.saleDate,
      sub_category_id: s.subCategoryId,
      quantity_sold: s.quantitySold,
      upload_session_id: s.uploadSessionId,
      created_at: s.createdAt,
    })),
    columns: [
      { key: 'id', label: 'id', type: 'PK', isPK: true, width: 'w-28' },
      { key: 'sale_date', label: 'sale_date', type: 'DATE', width: 'w-28' },
      { key: 'sub_category_id', label: 'sub_category_id', type: 'FK', isFK: true, fkRef: 'sub_categories.id', width: 'w-28' },
      { key: 'quantity_sold', label: 'quantity_sold', type: 'INTEGER', width: 'w-24' },
      { key: 'upload_session_id', label: 'upload_session_id', type: 'FK', isFK: true, fkRef: 'upload_sessions.id', width: 'w-28' },
      { key: 'created_at', label: 'created_at', type: 'TIMESTAMP', width: 'w-44' },
    ],
  },
];

// ==========================================
// Database SQL Views (read-only computed views)
// ==========================================

interface ViewDef {
  name: string;
  description: string;
  sql: string;
  getData: () => Record<string, unknown>[];
  columns: string[];
}

function getViews(): ViewDef[] {
  return [
    {
      name: 'v_sales_with_category',
      description: 'Ventes avec informations catégorie complètes',
      sql: `SELECT ds.id, ds.sale_date, ds.quantity_sold,
       sc.name as sub_category_name, sc.code,
       c.name as category_name, c.color
FROM daily_sales ds
JOIN sub_categories sc ON ds.sub_category_id = sc.id
JOIN categories c ON sc.category_id = c.id;`,
      getData: () => {
        const sales = DailySalesStore.getAll();
        return sales.slice(0, 100).map(s => {
          const sc = SubCategoryStore.getById(s.subCategoryId);
          const cat = sc ? CategoryStore.getById(sc.categoryId) : null;
          return {
            id: s.id,
            sale_date: s.saleDate,
            quantity_sold: s.quantitySold,
            sub_category_name: sc?.name ?? 'N/A',
            code: sc?.code ?? 'N/A',
            category_name: cat?.name ?? 'N/A',
            color: cat?.color ?? '#ccc',
          };
        });
      },
      columns: ['id', 'sale_date', 'quantity_sold', 'sub_category_name', 'code', 'category_name', 'color'],
    },
    {
      name: 'v_monthly_totals',
      description: 'Totaux mensuels par catégorie',
      sql: `SELECT c.name as category_name, c.color,
       strftime('%Y', ds.sale_date) as year,
       strftime('%m', ds.sale_date) as month,
       SUM(ds.quantity_sold) as total_sold,
       COUNT(DISTINCT ds.sale_date) as days_with_sales
FROM daily_sales ds
JOIN sub_categories sc ON ds.sub_category_id = sc.id
JOIN categories c ON sc.category_id = c.id
GROUP BY c.id, year, month;`,
      getData: () => {
        const categories = CategoryStore.getActive();
        const monthsSet = new Set<string>();
        DailySalesStore.getAll().forEach(s => {
          const parts = s.saleDate.split('-');
          if (parts.length >= 2) monthsSet.add(`${parts[0]}-${parts[1]}`);
        });

        const rows: Record<string, unknown>[] = [];
        for (const ym of Array.from(monthsSet).sort()) {
          const [y, m] = ym.split('-').map(Number);
          for (const cat of categories) {
            const total = DailySalesStore.getTotalForCategory(cat.id, y, m);
            if (total > 0) {
              const dates = DailySalesStore.getExistingDates(y, m);
              rows.push({
                category_name: cat.name,
                color: cat.color,
                year: y,
                month: m,
                total_sold: total,
                days_with_sales: dates.size,
              });
            }
          }
        }
        return rows;
      },
      columns: ['category_name', 'color', 'year', 'month', 'total_sold', 'days_with_sales'],
    },
    {
      name: 'v_performance',
      description: 'Performance avec objectifs et taux de complétion',
      sql: `SELECT c.name as category_name, c.color,
       mt.year, mt.month, mt.total_sold,
       o.target_value as objective,
       ROUND(CAST(mt.total_sold AS FLOAT) / o.target_value * 100, 2) as completion_rate
FROM v_monthly_totals mt
LEFT JOIN objectives o ON mt.category_id = o.category_id
  AND o.objective_type = 'monthly'
  AND mt.year = o.year AND mt.month = o.month;`,
      getData: () => {
        const categories = CategoryStore.getActive();
        const monthsSet = new Set<string>();
        DailySalesStore.getAll().forEach(s => {
          const parts = s.saleDate.split('-');
          if (parts.length >= 2) monthsSet.add(`${parts[0]}-${parts[1]}`);
        });

        const rows: Record<string, unknown>[] = [];
        for (const ym of Array.from(monthsSet).sort()) {
          const [y, m] = ym.split('-').map(Number);
          for (const cat of categories) {
            const total = DailySalesStore.getTotalForCategory(cat.id, y, m);
            if (total > 0) {
              const obj = ObjectiveStore.getForCategory(cat.id, y, m);
              const objVal = obj?.targetValue ?? null;
              const rate = objVal && objVal > 0 ? Math.round((total / objVal) * 10000) / 100 : null;
              rows.push({
                category_name: cat.name,
                color: cat.color,
                year: y,
                month: m,
                total_sold: total,
                objective: objVal ?? 'N/A',
                completion_rate: rate !== null ? `${rate}%` : 'N/A',
              });
            }
          }
        }
        return rows;
      },
      columns: ['category_name', 'color', 'year', 'month', 'total_sold', 'objective', 'completion_rate'],
    },
  ];
}

// ==========================================
// Helper components
// ==========================================

function TypeBadge({ type, isPK, isFK }: { type: string; isPK?: boolean; isFK?: boolean }) {
  if (isPK) return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-100 text-yellow-800 border border-yellow-300">
      <Hash className="w-2.5 h-2.5" /> PK
    </span>
  );
  if (isFK) return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
      FK
    </span>
  );

  const colors: Record<string, string> = {
    VARCHAR: 'bg-green-50 text-green-700 border-green-200',
    TEXT: 'bg-green-50 text-green-700 border-green-200',
    INTEGER: 'bg-purple-50 text-purple-700 border-purple-200',
    BOOLEAN: 'bg-orange-50 text-orange-700 border-orange-200',
    TIMESTAMP: 'bg-sky-50 text-sky-700 border-sky-200',
    DATE: 'bg-sky-50 text-sky-700 border-sky-200',
    JSON: 'bg-pink-50 text-pink-700 border-pink-200',
  };
  return (
    <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium border ${colors[type] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
      {type}
    </span>
  );
}

function CellValue({ value, type }: { value: unknown; type: string }) {
  if (value === null || value === undefined) {
    return <span className="text-gray-300 italic text-xs">NULL</span>;
  }
  if (type === 'BOOLEAN') {
    return value ? (
      <span className="inline-flex items-center gap-1 text-green-600 font-medium text-xs">
        <Check className="w-3 h-3" /> true
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-red-500 font-medium text-xs">
        <X className="w-3 h-3" /> false
      </span>
    );
  }
  if (type === 'JSON') {
    const str = String(value);
    return (
      <span className="text-xs font-mono text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded max-w-xs truncate inline-block" title={str}>
        {str.length > 40 ? str.slice(0, 40) + '...' : str}
      </span>
    );
  }
  if (type === 'TIMESTAMP') {
    const d = new Date(String(value));
    return (
      <span className="text-xs text-gray-600 font-mono" title={String(value)}>
        {d.toLocaleDateString('fr-FR')} {d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
      </span>
    );
  }
  if (type === 'PK' || type === 'FK') {
    return (
      <span className="text-xs font-mono text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
        {String(value)}
      </span>
    );
  }
  if (type === 'INTEGER') {
    return <span className="text-xs font-mono text-purple-700 font-semibold">{String(value)}</span>;
  }
  return <span className="text-xs text-gray-800">{String(value)}</span>;
}

// ==========================================
// Main Component
// ==========================================

export default function DatabaseViewer() {
  const [selectedTable, setSelectedTable] = useState<string>('users');
  const [selectedView, setSelectedView] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showSQL, setShowSQL] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [copiedSQL, setCopiedSQL] = useState(false);
  const [showSchema, setShowSchema] = useState(false);
  const [pageSize] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  const tableDef = TABLE_DEFS.find(t => t.name === selectedTable)!;
  const views = useMemo(() => getViews(), [refreshKey]);

  // Get data for table or view
  const rawData = useMemo(() => {
    if (selectedView) {
      const view = views.find(v => v.name === selectedView);
      return view ? view.getData() : [];
    }
    return tableDef.getData();
    // eslint-disable-next-line
  }, [selectedTable, selectedView, refreshKey]);

  // Filter
  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return rawData;
    const q = searchQuery.toLowerCase();
    return rawData.filter(row =>
      Object.values(row).some(v => String(v).toLowerCase().includes(q))
    );
  }, [rawData, searchQuery]);

  // Sort
  const sortedData = useMemo(() => {
    if (!sortColumn) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];
      const aStr = String(aVal ?? '');
      const bStr = String(bVal ?? '');
      const cmp = aStr.localeCompare(bStr, undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredData, sortColumn, sortDir]);

  // Pagination
  const totalPages = Math.ceil(sortedData.length / pageSize);
  const pagedData = sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (col: string) => {
    if (sortColumn === col) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(col);
      setSortDir('asc');
    }
  };

  const handleCopySQL = (sql: string) => {
    navigator.clipboard.writeText(sql);
    setCopiedSQL(true);
    setTimeout(() => setCopiedSQL(false), 2000);
  };

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
    setCurrentPage(1);
  };

  const handleExportTable = () => {
    const cols = selectedView
      ? views.find(v => v.name === selectedView)?.columns ?? []
      : tableDef.columns.map(c => c.key);
    
    const wb = XLSX.utils.book_new();
    const wsData = [cols, ...sortedData.map(row => cols.map(c => {
      const v = row[c];
      return v === null || v === undefined ? '' : String(v);
    }))];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = cols.map(() => ({ wch: 20 }));
    XLSX.utils.book_append_sheet(wb, ws, selectedView || selectedTable);

    const wbBinary = XLSX.write(wb, { bookType: 'xlsx', type: 'binary' });
    const buf = new ArrayBuffer(wbBinary.length);
    const view2 = new Uint8Array(buf);
    for (let i = 0; i < wbBinary.length; i++) {
      view2[i] = wbBinary.charCodeAt(i) & 0xFF;
    }
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `salespulse_${selectedView || selectedTable}.xlsx`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  };

  // Table stats
  const tableStats = useMemo(() => {
    return TABLE_DEFS.map(t => ({
      name: t.name,
      displayName: t.displayName,
      count: t.getData().length,
      icon: t.icon,
      color: t.color,
    }));
    // eslint-disable-next-line
  }, [refreshKey]);

  const currentColumns = selectedView
    ? views.find(v => v.name === selectedView)?.columns.map(c => ({ key: c, label: c, type: 'VARCHAR' as const })) ?? []
    : tableDef.columns;

  const currentSQL = selectedView
    ? views.find(v => v.name === selectedView)?.sql ?? ''
    : tableDef.sqlCreate;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 sticky top-0 z-20">
        <div className="px-4 lg:px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center">
                <DatabaseIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">SalesPulse Database</h1>
                <p className="text-xs text-gray-400">Explorateur de base de données • {tableStats.reduce((s, t) => s + t.count, 0)} enregistrements total</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSchema(!showSchema)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${showSchema ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
              >
                <Eye className="w-3.5 h-3.5" />
                Schéma
              </button>
              <button
                onClick={() => setShowSQL(!showSQL)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${showSQL ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
              >
                <Code className="w-3.5 h-3.5" />
                SQL
              </button>
              <button
                onClick={handleRefresh}
                className="p-2 bg-gray-800 text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar — Table List */}
        <aside className="w-60 lg:w-64 bg-gray-900 border-r border-gray-800 min-h-[calc(100vh-60px)] flex-shrink-0">
          {/* Tables */}
          <div className="p-3">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold px-2 mb-2">Tables ({TABLE_DEFS.length})</p>
            {tableStats.map(t => (
              <button
                key={t.name}
                onClick={() => { setSelectedTable(t.name); setSelectedView(null); setSearchQuery(''); setSortColumn(null); setCurrentPage(1); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all mb-0.5 ${
                  selectedTable === t.name && !selectedView
                    ? 'bg-gray-800 text-white ring-1 ring-gray-700'
                    : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
                }`}
              >
                <t.icon className="w-4 h-4 flex-shrink-0" style={{ color: t.color }} />
                <span className="flex-1 text-left font-mono text-xs">{t.displayName}</span>
                <span className="text-[10px] bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded font-mono">{t.count}</span>
              </button>
            ))}
          </div>

          {/* Views */}
          <div className="p-3 border-t border-gray-800">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold px-2 mb-2">Views ({views.length})</p>
            {views.map(v => (
              <button
                key={v.name}
                onClick={() => { setSelectedView(v.name); setSearchQuery(''); setSortColumn(null); setCurrentPage(1); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all mb-0.5 ${
                  selectedView === v.name
                    ? 'bg-gray-800 text-white ring-1 ring-gray-700'
                    : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
                }`}
              >
                <Eye className="w-4 h-4 flex-shrink-0 text-cyan-500" />
                <span className="flex-1 text-left font-mono text-[11px]">{v.name}</span>
              </button>
            ))}
          </div>

          {/* ER Diagram */}
          <div className="p-3 border-t border-gray-800">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold px-2 mb-2">Relations</p>
            <div className="space-y-1 text-[10px] font-mono text-gray-500 px-2">
              <p>users ──&lt; upload_sessions</p>
              <p>users ──&lt; objectives</p>
              <p>categories ──&lt; sub_categories</p>
              <p>categories ──&lt; objectives</p>
              <p>sub_categories ──&lt; daily_sales</p>
              <p>upload_sessions ──&lt; daily_sales</p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          {/* Table Title Bar */}
          <div className="px-4 lg:px-6 py-3 bg-gray-900/50 border-b border-gray-800 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              {selectedView ? (
                <Eye className="w-5 h-5 text-cyan-500" />
              ) : (
                <Table2 className="w-5 h-5" style={{ color: tableDef.color }} />
              )}
              <div>
                <h2 className="text-sm font-bold font-mono text-white">
                  {selectedView || tableDef.displayName}
                </h2>
                <p className="text-xs text-gray-500">
                  {selectedView
                    ? views.find(v => v.name === selectedView)?.description
                    : tableDef.description}
                  {' • '}{sortedData.length} row{sortedData.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  placeholder="Rechercher..."
                  className="pl-8 pr-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 w-48"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2">
                    <X className="w-3 h-3 text-gray-500 hover:text-white" />
                  </button>
                )}
              </div>

              <button
                onClick={handleExportTable}
                className="px-3 py-1.5 bg-gray-800 text-gray-300 hover:bg-gray-700 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Export
              </button>
            </div>
          </div>

          {/* SQL Panel */}
          <AnimatePresence>
            {showSQL && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-b border-gray-800"
              >
                <div className="px-4 lg:px-6 py-3 bg-gray-900/80">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
                      <Code className="w-3.5 h-3.5 text-blue-400" />
                      {selectedView ? 'VIEW SQL' : 'CREATE TABLE SQL'}
                    </span>
                    <button
                      onClick={() => handleCopySQL(currentSQL)}
                      className="text-xs text-gray-400 hover:text-white flex items-center gap-1 transition-colors"
                    >
                      {copiedSQL ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                      {copiedSQL ? 'Copié!' : 'Copier'}
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-emerald-300 bg-gray-950 rounded-lg p-4 overflow-x-auto border border-gray-800 leading-relaxed">
                    {currentSQL}
                  </pre>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Schema Panel */}
          <AnimatePresence>
            {showSchema && !selectedView && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-b border-gray-800"
              >
                <div className="px-4 lg:px-6 py-3 bg-gray-900/80">
                  <p className="text-xs text-gray-400 font-medium mb-2 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    Schéma de la table
                  </p>
                  <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
                    <table className="w-full">
                      <thead>
                        <tr className="text-xs text-gray-500 border-b border-gray-800">
                          <th className="text-left px-4 py-2 font-medium">Colonne</th>
                          <th className="text-left px-4 py-2 font-medium">Type</th>
                          <th className="text-left px-4 py-2 font-medium">Contraintes</th>
                          <th className="text-left px-4 py-2 font-medium">Référence FK</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tableDef.columns.map(col => (
                          <tr key={col.key} className="border-b border-gray-800/50 hover:bg-gray-900/50">
                            <td className="px-4 py-2 text-xs font-mono text-white">{col.label}</td>
                            <td className="px-4 py-2"><TypeBadge type={col.type} /></td>
                            <td className="px-4 py-2">
                              <div className="flex gap-1">
                                {col.isPK && <TypeBadge type="PK" isPK />}
                                {col.isFK && <TypeBadge type="FK" isFK />}
                              </div>
                            </td>
                            <td className="px-4 py-2 text-xs font-mono text-blue-400">{col.fkRef || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gray-900 border-b border-gray-800">
                  <th className="px-3 py-2 text-left text-[10px] text-gray-500 font-medium w-10">#</th>
                  {currentColumns.map(col => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className="px-3 py-2 text-left cursor-pointer hover:bg-gray-800/50 transition-colors group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-gray-400 font-mono font-medium uppercase">
                          {col.label}
                        </span>
                        {'type' in col && <TypeBadge type={col.type} isPK={'isPK' in col ? col.isPK : false} isFK={'isFK' in col ? col.isFK : false} />}
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity">
                          {sortColumn === col.key ? (
                            sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-emerald-400" /> : <ArrowDown className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 text-gray-600" />
                          )}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedData.length === 0 ? (
                  <tr>
                    <td colSpan={currentColumns.length + 1} className="text-center py-16">
                      <div className="text-gray-600">
                        <Filter className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">Aucun enregistrement trouvé</p>
                        {searchQuery && (
                          <p className="text-xs mt-1">
                            Essayez de modifier votre recherche
                          </p>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  pagedData.map((row, rowIdx) => {
                    const rowId = String(row['id'] || `${currentPage}-${rowIdx}`);
                    const globalIdx = (currentPage - 1) * pageSize + rowIdx + 1;
                    return (
                      <tr
                        key={rowId}
                        onClick={() => setExpandedRow(expandedRow === rowId ? null : rowId)}
                        className={`border-b border-gray-800/30 cursor-pointer transition-colors ${
                          expandedRow === rowId ? 'bg-gray-800/50' : 'hover:bg-gray-900/50'
                        } ${rowIdx % 2 === 0 ? 'bg-gray-950/30' : ''}`}
                      >
                        <td className="px-3 py-2 text-[10px] text-gray-600 font-mono">{globalIdx}</td>
                        {currentColumns.map(col => (
                          <td key={col.key} className="px-3 py-2">
                            <CellValue value={row[col.key]} type={'type' in col ? col.type : 'VARCHAR'} />
                          </td>
                        ))}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 lg:px-6 py-3 bg-gray-900/50 border-t border-gray-800 flex items-center justify-between">
              <p className="text-xs text-gray-500">
                Affichage {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, sortedData.length)} sur {sortedData.length}
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 bg-gray-800 text-gray-400 rounded text-xs hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  ← Préc
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let page: number;
                  if (totalPages <= 5) {
                    page = i + 1;
                  } else if (currentPage <= 3) {
                    page = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + i;
                  } else {
                    page = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-7 h-7 rounded text-xs font-medium transition-colors ${
                        currentPage === page ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 bg-gray-800 text-gray-400 rounded text-xs hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Suiv →
                </button>
              </div>
            </div>
          )}

          {/* Footer Stats */}
          <div className="px-4 lg:px-6 py-4 bg-gray-900/30 border-t border-gray-800">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {tableStats.map(t => (
                <div
                  key={t.name}
                  onClick={() => { setSelectedTable(t.name); setSelectedView(null); setSearchQuery(''); setSortColumn(null); setCurrentPage(1); }}
                  className={`px-3 py-2 rounded-lg cursor-pointer transition-all ${
                    selectedTable === t.name && !selectedView
                      ? 'bg-gray-800 ring-1 ring-gray-700'
                      : 'bg-gray-900/50 hover:bg-gray-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <t.icon className="w-3.5 h-3.5" style={{ color: t.color }} />
                    <span className="text-[10px] font-mono text-gray-400 uppercase">{t.displayName}</span>
                  </div>
                  <p className="text-lg font-bold text-white mt-1">{t.count}</p>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
