// ==========================================
// SalesPulse - Central Data Store
// ==========================================

import type {
  User, Category, SubCategory, Objective, DailySale,
  UploadSession, UploadWarning, ActivityItem,
  DashboardSummary, CategoryPerformance,
  DailyTrendPoint, TopProduct,
} from '../types';

// ==========================================
// INITIAL SEED DATA
// ==========================================

const now = new Date().toISOString();

const SEED_USERS: User[] = [
  { id: 'u1', username: 'admin', email: 'admin@salespulse.com', role: 'admin', isActive: true, createdAt: now, updatedAt: now },
  { id: 'u2', username: 'manager', email: 'manager@salespulse.com', role: 'manager', isActive: true, createdAt: now, updatedAt: now },
  { id: 'u3', username: 'viewer', email: 'viewer@salespulse.com', role: 'viewer', isActive: true, createdAt: now, updatedAt: now },
];

const SEED_CATEGORIES: Category[] = [
  { id: 'cat1', name: 'CLE', description: 'Clés Internet USB', color: '#3B82F6', icon: 'usb', displayOrder: 1, isActive: true, createdAt: now, updatedAt: now },
  { id: 'cat2', name: 'BOX', description: 'Box Internet', color: '#F97316', icon: 'wifi', displayOrder: 2, isActive: true, createdAt: now, updatedAt: now },
  { id: 'cat3', name: 'MODEM', description: 'Modems Internet', color: '#10B981', icon: 'router', displayOrder: 3, isActive: true, createdAt: now, updatedAt: now },
];

const SEED_SUBCATEGORIES: SubCategory[] = [
  { id: 'sc1', categoryId: 'cat1', name: 'CLE 3G', code: 'CLE3G', keywords: ['cle 3g', 'clé 3g', 'cle3g', 'usb 3g'], isActive: true, createdAt: now, updatedAt: now },
  { id: 'sc2', categoryId: 'cat1', name: 'CLE 4G', code: 'CLE4G', keywords: ['cle 4g', 'clé 4g', 'cle4g', 'usb 4g'], isActive: true, createdAt: now, updatedAt: now },
  { id: 'sc3', categoryId: 'cat1', name: 'CLE 5G', code: 'CLE5G', keywords: ['cle 5g', 'clé 5g', 'cle5g', 'usb 5g'], isActive: true, createdAt: now, updatedAt: now },
  { id: 'sc4', categoryId: 'cat2', name: 'BOX 3G', code: 'BOX3G', keywords: ['box 3g', 'box3g', 'routeur 3g'], isActive: true, createdAt: now, updatedAt: now },
  { id: 'sc5', categoryId: 'cat2', name: 'BOX 4G', code: 'BOX4G', keywords: ['box 4g', 'box4g', 'routeur 4g'], isActive: true, createdAt: now, updatedAt: now },
  { id: 'sc6', categoryId: 'cat2', name: 'BOX 5G', code: 'BOX5G', keywords: ['box 5g', 'box5g', 'routeur 5g'], isActive: true, createdAt: now, updatedAt: now },
  { id: 'sc7', categoryId: 'cat3', name: 'MODEM Standard', code: 'MODEM_STD', keywords: ['modem', 'modem standard', 'modem std'], isActive: true, createdAt: now, updatedAt: now },
  { id: 'sc8', categoryId: 'cat3', name: 'MODEM Pro', code: 'MODEM_PRO', keywords: ['modem pro', 'modem professionnel'], isActive: true, createdAt: now, updatedAt: now },
];

const SEED_OBJECTIVES: Objective[] = [
  { id: 'obj1', categoryId: 'cat1', objectiveType: 'monthly', year: 2026, month: 2, targetValue: 250, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj2', categoryId: 'cat2', objectiveType: 'monthly', year: 2026, month: 2, targetValue: 200, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj3', categoryId: 'cat3', objectiveType: 'monthly', year: 2026, month: 2, targetValue: 100, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj4', categoryId: 'cat1', objectiveType: 'monthly', year: 2026, month: 1, targetValue: 240, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj5', categoryId: 'cat2', objectiveType: 'monthly', year: 2026, month: 1, targetValue: 190, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj6', categoryId: 'cat3', objectiveType: 'monthly', year: 2026, month: 1, targetValue: 95, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj7', categoryId: 'cat1', objectiveType: 'yearly', year: 2026, month: null, targetValue: 3000, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj8', categoryId: 'cat2', objectiveType: 'yearly', year: 2026, month: null, targetValue: 2400, createdBy: 'u1', createdAt: now, updatedAt: now },
  { id: 'obj9', categoryId: 'cat3', objectiveType: 'yearly', year: 2026, month: null, targetValue: 1200, createdBy: 'u1', createdAt: now, updatedAt: now },
];

const SEED_ACTIVITIES: ActivityItem[] = [
  { id: 'a1', type: 'upload', message: 'Fichier ventes_janvier_2026.xlsx uploadé — 248 enregistrements', timestamp: '2026-02-01T09:00:00Z', userId: 'u1' },
  { id: 'a2', type: 'upload', message: 'Fichier ventes_fev_01-15_2026.xlsx uploadé — 120 enregistrements', timestamp: '2026-02-16T09:00:00Z', userId: 'u1' },
  { id: 'a3', type: 'update', message: 'Objectifs Janvier 2026 définis pour toutes les catégories', timestamp: '2026-01-03T10:00:00Z', userId: 'u1' },
  { id: 'a4', type: 'update', message: 'Objectifs Février 2026 définis: CLE 250, BOX 200, MODEM 100', timestamp: '2026-02-01T08:30:00Z', userId: 'u1' },
  { id: 'a5', type: 'alert', message: 'Alerte: Jours 16-28 février 2026 manquants', timestamp: '2026-02-16T09:01:00Z', userId: 'u1' },
  { id: 'a6', type: 'login', message: 'Connexion admin', timestamp: '2026-02-16T08:55:00Z', userId: 'u1' },
  { id: 'a7', type: 'create', message: 'Configuration initiale: 3 catégories, 8 sous-catégories', timestamp: '2026-01-02T09:00:00Z', userId: 'u1' },
];

// ==========================================
// STORE CLASS
// ==========================================

const STORAGE_KEY = 'salespulse_store_v2';

interface StoreData {
  users: User[];
  categories: Category[];
  subCategories: SubCategory[];
  objectives: Objective[];
  dailySales: DailySale[];
  uploadSessions: UploadSession[];
  activities: ActivityItem[];
}

function loadStore(): StoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        users: parsed.users || SEED_USERS,
        categories: parsed.categories || SEED_CATEGORIES,
        subCategories: parsed.subCategories || SEED_SUBCATEGORIES,
        objectives: parsed.objectives || SEED_OBJECTIVES,
        dailySales: parsed.dailySales || [],
        uploadSessions: parsed.uploadSessions || [],
        activities: parsed.activities || SEED_ACTIVITIES,
      };
    }
  } catch {
    // ignore
  }
  return {
    users: SEED_USERS,
    categories: SEED_CATEGORIES,
    subCategories: SEED_SUBCATEGORIES,
    objectives: SEED_OBJECTIVES,
    dailySales: [],
    uploadSessions: [],
    activities: SEED_ACTIVITIES,
  };
}

function saveStore(data: StoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

let _store = loadStore();

function persist() {
  saveStore(_store);
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ==========================================
// USER OPERATIONS
// ==========================================

export const UserStore = {
  getAll: (): User[] => [...(_store.users || [])],

  getById: (id: string): User | undefined => (_store.users || []).find(u => u.id === id),

  getByUsername: (username: string): User | undefined =>
    (_store.users || []).find(u => u.username.toLowerCase() === username.toLowerCase()),

  create: (data: { username: string; email: string; role: User['role']; password?: string }): User => {
    const user: User = {
      id: uid(),
      username: data.username,
      email: data.email,
      role: data.role,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    _store.users = [...(_store.users || []), user];
    persist();
    return user;
  },

  update: (id: string, data: Partial<User>): User | null => {
    const idx = (_store.users || []).findIndex(u => u.id === id);
    if (idx === -1) return null;
    const updated = { ..._store.users[idx], ...data, updatedAt: new Date().toISOString() };
    _store.users = [...(_store.users || []).slice(0, idx), updated, ...(_store.users || []).slice(idx + 1)];
    persist();
    return updated;
  },

  delete: (id: string): boolean => {
    const len = (_store.users || []).length;
    _store.users = (_store.users || []).filter(u => u.id !== id);
    persist();
    return (_store.users || []).length < len;
  },

  toggleActive: (id: string): User | null => {
    const idx = (_store.users || []).findIndex(u => u.id === id);
    if (idx === -1) return null;
    const updated = { ..._store.users[idx], isActive: !_store.users[idx].isActive, updatedAt: new Date().toISOString() };
    _store.users = [...(_store.users || []).slice(0, idx), updated, ...(_store.users || []).slice(idx + 1)];
    persist();
    return updated;
  },
};

// ==========================================
// CATEGORY OPERATIONS
// ==========================================

export const CategoryStore = {
  getAll: (): Category[] => [...(_store.categories || [])].sort((a, b) => a.displayOrder - b.displayOrder),

  getActive: (): Category[] => {
    const categories = _store.categories || [];
    return categories.filter(c => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder);
  },

  getById: (id: string): Category | undefined => (_store.categories || []).find(c => c.id === id),

  create: (data: { name: string; description: string; color: string; icon: string }): Category => {
    const categories = _store.categories || [];
    const maxOrder = Math.max(0, ...categories.map(c => c.displayOrder));
    const cat: Category = {
      id: uid(),
      name: data.name,
      description: data.description,
      color: data.color,
      icon: data.icon,
      displayOrder: maxOrder + 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    _store.categories = [...categories, cat];
    persist();
    return cat;
  },

  update: (id: string, data: Partial<Category>): Category | null => {
    const idx = (_store.categories || []).findIndex(c => c.id === id);
    if (idx === -1) return null;
    const updated = { ..._store.categories[idx], ...data, updatedAt: new Date().toISOString() };
    _store.categories = [...(_store.categories || []).slice(0, idx), updated, ...(_store.categories || []).slice(idx + 1)];
    persist();
    return updated;
  },

  delete: (id: string): boolean => {
    const len = (_store.categories || []).length;
    const subIdsToDelete = new Set((_store.subCategories || []).filter(sc => sc.categoryId === id).map(sc => sc.id));
    _store.categories = (_store.categories || []).filter(c => c.id !== id);
    _store.subCategories = (_store.subCategories || []).filter(sc => sc.categoryId !== id);
    _store.objectives = (_store.objectives || []).filter(o => o.categoryId !== id);
    _store.dailySales = (_store.dailySales || []).filter(s => !subIdsToDelete.has(s.subCategoryId));
    persist();
    return (_store.categories || []).length < len;
  },

  toggleActive: (id: string): Category | null => {
    const idx = (_store.categories || []).findIndex(c => c.id === id);
    if (idx === -1) return null;
    const updated = { ..._store.categories[idx], isActive: !_store.categories[idx].isActive, updatedAt: new Date().toISOString() };
    _store.categories = [...(_store.categories || []).slice(0, idx), updated, ...(_store.categories || []).slice(idx + 1)];
    persist();
    return updated;
  },
};

// ==========================================
// SUBCATEGORY OPERATIONS
// ==========================================

export const SubCategoryStore = {
  getAll: (): SubCategory[] => [...(_store.subCategories || [])],

  getByCategory: (categoryId: string): SubCategory[] =>
    (_store.subCategories || []).filter(sc => sc.categoryId === categoryId),

  getActive: (): SubCategory[] =>
    (_store.subCategories || []).filter(sc => sc.isActive),

  getById: (id: string): SubCategory | undefined =>
    (_store.subCategories || []).find(sc => sc.id === id),

  create: (data: { categoryId: string; name: string; code: string; keywords: string[] }): SubCategory => {
    const sc: SubCategory = {
      id: uid(),
      categoryId: data.categoryId,
      name: data.name,
      code: data.code,
      keywords: data.keywords,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    _store.subCategories = [...(_store.subCategories || []), sc];
    persist();
    return sc;
  },

  update: (id: string, data: Partial<SubCategory>): SubCategory | null => {
    const idx = (_store.subCategories || []).findIndex(sc => sc.id === id);
    if (idx === -1) return null;
    const updated = { ..._store.subCategories[idx], ...data, updatedAt: new Date().toISOString() };
    _store.subCategories = [...(_store.subCategories || []).slice(0, idx), updated, ...(_store.subCategories || []).slice(idx + 1)];
    persist();
    return updated;
  },

  delete: (id: string): boolean => {
    const len = (_store.subCategories || []).length;
    _store.subCategories = (_store.subCategories || []).filter(sc => sc.id !== id);
    _store.dailySales = (_store.dailySales || []).filter(s => s.subCategoryId !== id);
    persist();
    return (_store.subCategories || []).length < len;
  },

  findByKeyword: (productName: string): SubCategory | undefined => {
    const normalized = productName.toLowerCase().trim();
    return (_store.subCategories || []).find(sc =>
      sc.isActive && sc.keywords.some(kw => normalized.includes(kw) || kw.includes(normalized))
    );
  },
};

// ==========================================
// OBJECTIVE OPERATIONS
// ==========================================

export const ObjectiveStore = {
  getAll: (): Objective[] => [...(_store.objectives || [])],

  getMonthly: (year: number, month: number): Objective[] =>
    (_store.objectives || []).filter(o => o.objectiveType === 'monthly' && o.year === year && o.month === month),

  getYearly: (year: number): Objective[] =>
    (_store.objectives || []).filter(o => o.objectiveType === 'yearly' && o.year === year),

  getForCategory: (categoryId: string, year: number, month: number): Objective | undefined =>
    (_store.objectives || []).find(o =>
      o.categoryId === categoryId && o.objectiveType === 'monthly' && o.year === year && o.month === month
    ),

  create: (data: { categoryId: string; objectiveType: 'monthly' | 'yearly'; year: number; month: number | null; targetValue: number; createdBy: string }): Objective => {
    _store.objectives = (_store.objectives || []).filter(o =>
      !(o.categoryId === data.categoryId && o.objectiveType === data.objectiveType && o.year === data.year && o.month === data.month)
    );
    const obj: Objective = {
      id: uid(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    _store.objectives = [...(_store.objectives || []), obj];
    persist();
    return obj;
  },

  update: (id: string, data: Partial<Objective>): Objective | null => {
    const idx = (_store.objectives || []).findIndex(o => o.id === id);
    if (idx === -1) return null;
    const updated = { ..._store.objectives[idx], ...data, updatedAt: new Date().toISOString() };
    _store.objectives = [...(_store.objectives || []).slice(0, idx), updated, ...(_store.objectives || []).slice(idx + 1)];
    persist();
    return updated;
  },

  delete: (id: string): boolean => {
    const len = (_store.objectives || []).length;
    _store.objectives = (_store.objectives || []).filter(o => o.id !== id);
    persist();
    return (_store.objectives || []).length < len;
  },
};

// ==========================================
// DAILY SALES OPERATIONS
// ==========================================

export const DailySalesStore = {
  getAll: (): DailySale[] => [...(_store.dailySales || [])],

  getByMonth: (year: number, month: number): DailySale[] => {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    return (_store.dailySales || []).filter(s => s.saleDate.startsWith(prefix));
  },

  getBySubCategory: (subCategoryId: string, year: number, month: number): DailySale[] => {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    return (_store.dailySales || []).filter(s => s.subCategoryId === subCategoryId && s.saleDate.startsWith(prefix));
  },

  getExistingDates: (year: number, month: number): Set<string> => {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const dates = new Set<string>();
    (_store.dailySales || []).filter(s => s.saleDate.startsWith(prefix)).forEach(s => dates.add(s.saleDate));
    return dates;
  },

  addBatch: (sales: Omit<DailySale, 'id' | 'createdAt'>[]): number => {
    let count = 0;
    for (const sale of sales) {
      const exists = (_store.dailySales || []).some(
        s => s.saleDate === sale.saleDate && s.subCategoryId === sale.subCategoryId
      );
      if (!exists) {
        _store.dailySales = [...(_store.dailySales || []), {
          ...sale,
          id: uid(),
          createdAt: new Date().toISOString(),
        }];
        count++;
      }
    }
    persist();
    return count;
  },

  getTotalForSubCategory: (subCategoryId: string, year: number, month: number): number => {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    return (_store.dailySales || [])
      .filter(s => s.subCategoryId === subCategoryId && s.saleDate.startsWith(prefix))
      .reduce((sum, s) => sum + s.quantitySold, 0);
  },

  getTotalForCategory: (categoryId: string, year: number, month: number): number => {
    const subcats = SubCategoryStore.getByCategory(categoryId).filter(sc => sc.isActive);
    return subcats.reduce((sum, sc) => sum + DailySalesStore.getTotalForSubCategory(sc.id, year, month), 0);
  },

  getDailyTotalsForCategory: (categoryId: string, year: number, month: number): Record<string, number> => {
    const subcats = SubCategoryStore.getByCategory(categoryId).filter(sc => sc.isActive);
    const subIds = new Set(subcats.map(sc => sc.id));
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const totals: Record<string, number> = {};
    (_store.dailySales || [])
      .filter(s => subIds.has(s.subCategoryId) && s.saleDate.startsWith(prefix))
      .forEach(s => {
        totals[s.saleDate] = (totals[s.saleDate] || 0) + s.quantitySold;
      });
    return totals;
  },

  clearMonth: (year: number, month: number): void => {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    _store.dailySales = (_store.dailySales || []).filter(s => !s.saleDate.startsWith(prefix));
    persist();
  },
};

// ==========================================
// UPLOAD SESSION OPERATIONS
// ==========================================

export const UploadSessionStore = {
  getAll: (): UploadSession[] => [...(_store.uploadSessions || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),

  getById: (id: string): UploadSession | undefined => (_store.uploadSessions || []).find(s => s.id === id),

  create: (data: Omit<UploadSession, 'id' | 'createdAt'>): UploadSession => {
    const session: UploadSession = {
      ...data,
      id: uid(),
      createdAt: new Date().toISOString(),
    };
    _store.uploadSessions = [...(_store.uploadSessions || []), session];
    persist();
    return session;
  },

  update: (id: string, data: Partial<UploadSession>): void => {
    const idx = (_store.uploadSessions || []).findIndex(s => s.id === id);
    if (idx !== -1) {
      const updated = { ..._store.uploadSessions[idx], ...data };
      _store.uploadSessions = [...(_store.uploadSessions || []).slice(0, idx), updated, ...(_store.uploadSessions || []).slice(idx + 1)];
      persist();
    }
  },
};

// ==========================================
// ACTIVITY LOG
// ==========================================

export const ActivityStore = {
  getAll: (): ActivityItem[] => [...(_store.activities || [])].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),

  getRecent: (limit: number = 10): ActivityItem[] =>
    ActivityStore.getAll().slice(0, limit),

  add: (data: Omit<ActivityItem, 'id' | 'timestamp'>): ActivityItem => {
    const activity: ActivityItem = {
      ...data,
      id: uid(),
      timestamp: new Date().toISOString(),
    };
    _store.activities = [...(_store.activities || []), activity];
    persist();
    return activity;
  },
};

// ==========================================
// DASHBOARD SERVICE
// ==========================================

export const DashboardService = {
  getSummaryFiltered: (year: number, month: number, startDay?: number, endDay?: number): DashboardSummary => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const sd = startDay ?? 1;
    const ed = endDay ?? daysInMonth;

    const rangeDates = new Set<string>();
    for (let d = sd; d <= ed; d++) {
      rangeDates.add(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }

    // Récupérer TOUTES les ventes
    const allSales = _store.dailySales || [];
    
    // Grouper les ventes par catégorie
    const categorySales: Map<string, { sold: number; cat: Category }> = new Map();
    
    for (const sale of allSales) {
      if (!rangeDates.has(sale.saleDate)) continue;
      
      const subCat = SubCategoryStore.getById(sale.subCategoryId);
      if (!subCat) continue;
      
      const category = CategoryStore.getById(subCat.categoryId);
      if (!category) continue;
      
      const existing = categorySales.get(category.id);
      if (existing) {
        existing.sold += sale.quantitySold;
      } else {
        categorySales.set(category.id, { sold: sale.quantitySold, cat: category });
      }
    }
    
    // Récupérer toutes les catégories actives
    const activeCategories = CategoryStore.getActive();
    
    // Récupérer tous les objectifs
    const objectives = _store.objectives || [];
    
    // Collecter tous les IDs de catégories à traiter
    const categoryIdsToProcess = new Set<string>();
    
    // Ajouter les catégories avec ventes
    for (const catId of categorySales.keys()) {
      categoryIdsToProcess.add(catId);
    }
    
    // Ajouter les catégories avec objectifs
    for (const obj of objectives) {
      if (obj.objectiveType === 'monthly' && obj.year === year && obj.month === month) {
        categoryIdsToProcess.add(obj.categoryId);
      }
    }
    
    // Ajouter les catégories actives
    for (const cat of activeCategories) {
      categoryIdsToProcess.add(cat.id);
    }
    
    const catPerfs: CategoryPerformance[] = [];
    let totalSold = 0;
    let totalObjective = 0;
    
    // Pour chaque catégorie à traiter
    for (const catId of categoryIdsToProcess) {
      const cat = CategoryStore.getById(catId);
      if (!cat) continue;
      
      const sold = categorySales.get(catId)?.sold || 0;
      
      const obj = objectives.find(o => 
        o.categoryId === cat.id && 
        o.objectiveType === 'monthly' && 
        o.year === year && 
        o.month === month
      );
      const fullObjVal = obj?.targetValue ?? null;
      const daysInRange = ed - sd + 1;
      const proRatedObj = fullObjVal && fullObjVal > 0 
        ? Math.round((fullObjVal / daysInMonth) * daysInRange) 
        : null;
      
      const rate = proRatedObj && proRatedObj > 0 
        ? Math.round((sold / proRatedObj) * 10000) / 100 
        : 0;
      
      const subcats = SubCategoryStore.getByCategory(cat.id).filter(sc => sc.isActive);
      const subTotals: Record<string, number> = {};
      for (const sc of subcats) {
        const scSales = allSales.filter(s => s.subCategoryId === sc.id && rangeDates.has(s.saleDate));
        subTotals[sc.id] = scSales.reduce((sum, s) => sum + s.quantitySold, 0);
      }
      
      const subPerfs = subcats.map(sc => ({
        id: sc.id,
        name: sc.name,
        code: sc.code,
        totalSold: subTotals[sc.id] || 0
      }));
      
      // Calculer la tendance
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      const prevPrefix = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
      const prevSales = allSales.filter(s => 
        s.saleDate.startsWith(prevPrefix) && 
        subcats.some(sc => sc.id === s.subCategoryId)
      );
      const prevSold = prevSales.reduce((sum, s) => sum + s.quantitySold, 0);
      const trend: 'up' | 'down' | 'stable' = sold > prevSold ? 'up' : sold < prevSold ? 'down' : 'stable';
      
      // Ne pas ajouter les catégories qui n'ont ni ventes ni objectifs (sauf si elles sont actives)
      if (sold === 0 && !proRatedObj && !activeCategories.some(c => c.id === cat.id)) {
        continue;
      }
      
      catPerfs.push({
        id: cat.id,
        name: cat.name,
        color: cat.color,
        icon: cat.icon,
        totalSold: sold,
        objective: proRatedObj,
        completionRate: rate,
        status: rate >= 80 ? 'success' : rate >= 50 ? 'warning' : 'danger',
        subCategories: subPerfs,
        trend
      });
      
      totalSold += sold;
      totalObjective += proRatedObj ?? 0;
    }
    
    // Trier par total vendu (décroissant)
    catPerfs.sort((a, b) => b.totalSold - a.totalSold);
    
    // Récupérer les alertes
    const alerts: UploadWarning[] = [];
    const sessions = UploadSessionStore.getAll();
    for (const s of sessions) {
      for (const w of s.warnings) alerts.push(w);
    }
    
    // Vérifier les jours manquants
    const existingDates = DailySalesStore.getExistingDates(year, month);
    const missingInRange: string[] = [];
    for (const ds of rangeDates) {
      if (!existingDates.has(ds)) missingInRange.push(ds);
    }
    const daysInRange = ed - sd + 1;
    if (missingInRange.length > 0 && missingInRange.length < daysInRange) {
      alerts.push({
        type: 'MISSING_DAYS',
        message: `${missingInRange.length} jour(s) sans données dans la période sélectionnée`,
        dates: missingInRange.slice(0, 10)
      });
    }
    
    return {
      period: { year, month },
      categories: catPerfs,
      overall: {
        totalSold,
        totalObjective,
        completionRate: totalObjective > 0 
          ? Math.round((totalSold / totalObjective) * 10000) / 100 
          : 0
      },
      alerts
    };
  },

  getDailyTrendFiltered: (year: number, month: number, startDay?: number, endDay?: number): DailyTrendPoint[] => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const sd = startDay ?? 1;
    const ed = endDay ?? daysInMonth;
    
    // Récupérer toutes les catégories avec ventes
    const allSales = _store.dailySales || [];
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const monthSales = allSales.filter(s => s.saleDate.startsWith(prefix));
    
    const categoryNames = new Set<string>();
    for (const sale of monthSales) {
      const subCat = SubCategoryStore.getById(sale.subCategoryId);
      if (subCat) {
        const cat = CategoryStore.getById(subCat.categoryId);
        if (cat) categoryNames.add(cat.name);
      }
    }
    
    const existingDates = DailySalesStore.getExistingDates(year, month);
    const trend: DailyTrendPoint[] = [];
    
    for (let d = sd; d <= ed; d++) {
      const ds = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!existingDates.has(ds)) continue;
      
      const point: DailyTrendPoint = { date: `${String(d).padStart(2, '0')}/${String(month).padStart(2, '0')}` };
      
      for (const catName of categoryNames) {
        const cat = CategoryStore.getActive().find(c => c.name === catName);
        if (cat) {
          const dailyTotals = DailySalesStore.getDailyTotalsForCategory(cat.id, year, month);
          point[catName] = dailyTotals[ds] || 0;
        }
      }
      
      trend.push(point);
    }
    
    return trend;
  },

  getTopProductsFiltered: (year: number, month: number, startDay?: number, endDay?: number, limit = 6): TopProduct[] => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const sd = startDay ?? 1;
    const ed = endDay ?? daysInMonth;

    const rangeDates = new Set<string>();
    for (let d = sd; d <= ed; d++) {
      rangeDates.add(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }

    const categories = CategoryStore.getActive() || [];
    const products: TopProduct[] = [];

    for (const cat of categories) {
      const subs = SubCategoryStore.getByCategory(cat.id).filter(sc => sc.isActive);
      for (const sc of subs) {
        let total = 0;
        for (const sale of (_store.dailySales || [])) {
          if (sale.subCategoryId === sc.id && rangeDates.has(sale.saleDate)) {
            total += sale.quantitySold;
          }
        }
        if (total > 0) {
          products.push({ id: sc.id, name: sc.name, categoryName: cat.name, color: cat.color, totalSold: total });
        }
      }
    }

    return products.sort((a, b) => b.totalSold - a.totalSold).slice(0, limit);
  },

  getSummary: (year: number, month: number): DashboardSummary => {
    return DashboardService.getSummaryFiltered(year, month);
  },

  getDailyTrend: (year: number, month: number): DailyTrendPoint[] => {
    return DashboardService.getDailyTrendFiltered(year, month);
  },

  getTopProducts: (year: number, month: number, limit = 6): TopProduct[] => {
    return DashboardService.getTopProductsFiltered(year, month, 1, new Date(year, month, 0).getDate(), limit);
  },

  getMonthlyTrend: (year: number, monthsBack = 6): { month: string; total: number; target: number }[] => {
    const result: { month: string; total: number; target: number }[] = [];
    const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

    for (let i = monthsBack - 1; i >= 0; i--) {
      const m = new Date(year, new Date().getMonth() - i, 1);
      const y = m.getFullYear();
      const mo = m.getMonth() + 1;

      const categories = CategoryStore.getActive() || [];
      let total = 0;
      let target = 0;
      for (const cat of categories) {
        total += DailySalesStore.getTotalForCategory(cat.id, y, mo);
        const obj = ObjectiveStore.getForCategory(cat.id, y, mo);
        target += obj?.targetValue ?? 0;
      }

      result.push({
        month: monthNames[mo - 1],
        total,
        target: target || 550,
      });
    }
    return result;
  },
};

// ==========================================
// UTILITY: Get all months that have data or objectives
// ==========================================

export const StoreUtils = {
  getAvailableMonths: (): { value: string; label: string; year: number; month: number }[] => {
    const monthNames = [
      'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
    ];
    const monthSet = new Set<string>();

    for (const sale of (_store.dailySales || [])) {
      const parts = sale.saleDate.split('-');
      if (parts.length >= 2) {
        monthSet.add(`${parts[0]}-${parts[1]}`);
      }
    }

    for (const obj of (_store.objectives || [])) {
      if (obj.objectiveType === 'monthly' && obj.month) {
        monthSet.add(`${obj.year}-${String(obj.month).padStart(2, '0')}`);
      }
    }

    const now = new Date();
    monthSet.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);

    const sorted = Array.from(monthSet).sort().reverse();

    const result = sorted.map(val => {
      const [y, m] = val.split('-').map(Number);
      return {
        value: val,
        label: `${monthNames[m - 1]} ${y}`,
        year: y,
        month: m,
      };
    });

    return result;
  },

  exportDashboardCSV: (year: number, month: number): void => {
    const categories = CategoryStore.getActive();
    const monthNames = [
      'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
    ];

    const lines: string[] = [];

    lines.push(`SalesPulse - Rapport de Performance`);
    lines.push(`Période: ${monthNames[month - 1]} ${year}`);
    lines.push(`Exporté le: ${new Date().toLocaleString('fr-FR')}`);
    lines.push('');

    lines.push('=== RÉSUMÉ PAR CATÉGORIE ===');
    lines.push('Catégorie;Vendu;Objectif;Taux de Réalisation (%);Statut');

    let grandTotalSold = 0;
    let grandTotalObj = 0;

    for (const cat of categories) {
      const sold = DailySalesStore.getTotalForCategory(cat.id, year, month);
      const obj = ObjectiveStore.getForCategory(cat.id, year, month);
      const objVal = obj?.targetValue ?? 0;
      const rate = objVal > 0 ? Math.round((sold / objVal) * 10000) / 100 : 0;
      const status = rate >= 80 ? 'Bon' : rate >= 50 ? 'Moyen' : 'Faible';
      lines.push(`${cat.name};${sold};${objVal || 'N/A'};${rate};${status}`);
      grandTotalSold += sold;
      grandTotalObj += objVal;
    }

    const grandRate = grandTotalObj > 0 ? Math.round((grandTotalSold / grandTotalObj) * 10000) / 100 : 0;
    lines.push(`TOTAL;${grandTotalSold};${grandTotalObj};${grandRate};${grandRate >= 80 ? 'Bon' : grandRate >= 50 ? 'Moyen' : 'Faible'}`);
    lines.push('');

    lines.push('=== DÉTAIL PAR SOUS-CATÉGORIE ===');
    lines.push('Catégorie;Sous-Catégorie;Total Vendu');

    for (const cat of categories) {
      const subs = SubCategoryStore.getByCategory(cat.id).filter(sc => sc.isActive);
      for (const sc of subs) {
        const total = DailySalesStore.getTotalForSubCategory(sc.id, year, month);
        lines.push(`${cat.name};${sc.name};${total}`);
      }
    }

    lines.push('');

    lines.push('=== VENTES JOURNALIÈRES ===');

    const allSubs = categories.flatMap(cat =>
      SubCategoryStore.getByCategory(cat.id).filter(sc => sc.isActive)
    );
    const dailyHeader = ['Date', ...allSubs.map(sc => sc.name), 'TOTAL'].join(';');
    lines.push(dailyHeader);

    const daysInMonth = new Date(year, month, 0).getDate();
    const existingDates = DailySalesStore.getExistingDates(year, month);

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!existingDates.has(dateStr)) continue;

      let dayTotal = 0;
      const values: number[] = [];
      for (const sc of allSubs) {
        const sales = (_store.dailySales || []).filter(
          s => s.saleDate === dateStr && s.subCategoryId === sc.id
        );
        const qty = sales.reduce((sum, s) => sum + s.quantitySold, 0);
        values.push(qty);
        dayTotal += qty;
      }
      lines.push([`${String(d).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`, ...values, dayTotal].join(';'));
    }

    const BOM = '\uFEFF';
    const csvContent = BOM + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SalesPulse_Rapport_${monthNames[month - 1]}_${year}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  },

  exportDashboardExcel: (year: number, month: number): void => {
    const categories = CategoryStore.getActive();
    const monthNames = [
      'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
    ];

    const wb = XLSX.utils.book_new();

    const summaryData: (string | number)[][] = [
      ['SalesPulse - Rapport de Performance'],
      [`Période: ${monthNames[month - 1]} ${year}`],
      [`Exporté le: ${new Date().toLocaleString('fr-FR')}`],
      [],
      ['Catégorie', 'Vendu', 'Objectif', 'Taux (%)', 'Statut'],
    ];

    let grandTotalSold = 0;
    let grandTotalObj = 0;

    for (const cat of categories) {
      const sold = DailySalesStore.getTotalForCategory(cat.id, year, month);
      const obj = ObjectiveStore.getForCategory(cat.id, year, month);
      const objVal = obj?.targetValue ?? 0;
      const rate = objVal > 0 ? Math.round((sold / objVal) * 10000) / 100 : 0;
      const status = rate >= 80 ? '✅ Bon' : rate >= 50 ? '⚠️ Moyen' : '❌ Faible';
      summaryData.push([cat.name, sold, objVal || 'N/A' as any, rate, status]);
      grandTotalSold += sold;
      grandTotalObj += objVal;
    }

    const grandRate = grandTotalObj > 0 ? Math.round((grandTotalSold / grandTotalObj) * 10000) / 100 : 0;
    summaryData.push(['TOTAL', grandTotalSold, grandTotalObj, grandRate, grandRate >= 80 ? '✅ Bon' : grandRate >= 50 ? '⚠️ Moyen' : '❌ Faible']);

    const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
    ws1['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Résumé');

    const allSubs = categories.flatMap(cat =>
      SubCategoryStore.getByCategory(cat.id).filter(sc => sc.isActive)
    );

    const dailyData: (string | number)[][] = [
      ['Date', ...allSubs.map(sc => sc.name), 'TOTAL'],
    ];

    const daysInMonth = new Date(year, month, 0).getDate();
    const existingDates = DailySalesStore.getExistingDates(year, month);

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!existingDates.has(dateStr)) continue;

      let dayTotal = 0;
      const values: number[] = [];
      for (const sc of allSubs) {
        const sales = (_store.dailySales || []).filter(
          s => s.saleDate === dateStr && s.subCategoryId === sc.id
        );
        const qty = sales.reduce((sum, s) => sum + s.quantitySold, 0);
        values.push(qty);
        dayTotal += qty;
      }
      dailyData.push([`${String(d).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`, ...values, dayTotal]);
    }

    const ws2 = XLSX.utils.aoa_to_sheet(dailyData);
    ws2['!cols'] = [{ wch: 14 }, ...allSubs.map(() => ({ wch: 16 })), { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Détail Journalier');

    const subData: (string | number)[][] = [
      ['Catégorie', 'Sous-Catégorie', 'Code', 'Total Vendu'],
    ];

    for (const cat of categories) {
      const subs = SubCategoryStore.getByCategory(cat.id).filter(sc => sc.isActive);
      for (const sc of subs) {
        const total = DailySalesStore.getTotalForSubCategory(sc.id, year, month);
        subData.push([cat.name, sc.name, sc.code, total]);
      }
    }

    const ws3 = XLSX.utils.aoa_to_sheet(subData);
    ws3['!cols'] = [{ wch: 15 }, { wch: 20 }, { wch: 12 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws3, 'Sous-Catégories');

    function downloadWorkbook(wb: any, filename: string): void {
      const wbBinary = XLSX.write(wb, { bookType: 'xlsx', type: 'binary' });
      const buf = new ArrayBuffer(wbBinary.length);
      const view = new Uint8Array(buf);
      for (let i = 0; i < wbBinary.length; i++) {
        view[i] = wbBinary.charCodeAt(i) & 0xFF;
      }
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 200);
    }

    downloadWorkbook(wb, `SalesPulse_Rapport_${monthNames[month - 1]}_${year}.xlsx`);
  },
};

// ==========================================
// RESET STORE
// ==========================================

export function resetStore(): void {
  const emptyStore = {
    users: SEED_USERS,
    categories: SEED_CATEGORIES,
    subCategories: SEED_SUBCATEGORIES,
    objectives: SEED_OBJECTIVES,
    dailySales: [],
    uploadSessions: [],
    activities: SEED_ACTIVITIES,
  };
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyStore));
  _store = emptyStore;
}

// ==========================================
// SYNC FUNCTION
// ==========================================

export async function syncMonthToLocal(year: number, month: number, token: string): Promise<{ success: boolean; count: number }> {
    console.log(`🔄 Synchronisation automatique de ${month}/${year} vers localStorage...`);
    
    try {
        const headers = { 'Authorization': `Bearer ${token}` };
        
        const salesRes = await fetch(`/api/daily-sales?year=${year}&month=${month}`, { headers });
        if (!salesRes.ok) throw new Error(`HTTP ${salesRes.status}`);
        const sales = await salesRes.json();
        
        if (sales.length === 0) {
            console.log(`📭 Aucune donnée à synchroniser pour ${month}/${year}`);
            return { success: false, count: 0 };
        }
        
        const [catsRes, subsRes] = await Promise.all([
            fetch('/api/categories', { headers }),
            fetch('/api/subcategories', { headers })
        ]);
        const categories = await catsRes.json();
        const subCategories = await subsRes.json();
        
        const sessionsRes = await fetch('/api/upload/sessions', { headers });
        const uploadSessions = await sessionsRes.json();
        
        let store: any = {};
        try {
            const raw = localStorage.getItem('salespulse_store_v2');
            if (raw) store = JSON.parse(raw);
        } catch (e) {
            console.warn('Impossible de lire le store existant');
        }
        
        const monthStr = String(month).padStart(2, '0');
        const prefix = `${year}-${monthStr}`;
        
        const oldCount = (store.dailySales || []).filter((s: any) => s.saleDate?.startsWith(prefix)).length;
        
        store.dailySales = (store.dailySales || []).filter((s: any) => !s.saleDate?.startsWith(prefix));
        store.dailySales.push(...sales);
        store.categories = categories;
        store.subCategories = subCategories;
        store.uploadSessions = uploadSessions;
        
        localStorage.setItem('salespulse_store_v2', JSON.stringify(store));
        
        console.log(`✅ Synchronisation réussie: ${sales.length} enregistrements pour ${month}/${year} (${oldCount} anciens remplacés)`);
        return { success: true, count: sales.length };
        
    } catch (error) {
        console.error('❌ Erreur de synchronisation:', error);
        return { success: false, count: 0 };
    }
}

import * as XLSX from 'xlsx';