// ==========================================
// SalesPulse - Complete Type Definitions
// ==========================================

export type UserRole = 'admin' | 'manager' | 'viewer';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubCategory {
  id: string;
  categoryId: string;
  name: string;
  code: string;
  keywords: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Objective {
  id: string;
  categoryId: string;
  objectiveType: 'monthly' | 'yearly';
  year: number;
  month: number | null; // null for yearly
  targetValue: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailySale {
  id: string;
  saleDate: string; // YYYY-MM-DD
  subCategoryId: string;
  quantitySold: number;
  uploadSessionId: string;
  createdAt: string;
}

export interface UploadSession {
  id: string;
  filename: string;
  fileHash: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  totalRecords: number;
  status: 'pending' | 'processing' | 'completed' | 'error';
  warnings: UploadWarning[];
  errors: UploadError[];
  uploadedBy: string;
  createdAt: string;
}

export interface UploadWarning {
  type: 'MISSING_DAYS' | 'DUPLICATE_DAYS' | 'OVERLAP_WITH_EXISTING' | 'UNKNOWN_PRODUCT' | 'AUTO_CREATED_PRODUCTS';
  message: string;
  dates?: string[];
  products?: string[];
}

export interface UploadError {
  type: 'INVALID_FORMAT' | 'EMPTY_FILE' | 'PROCESSING_ERROR';
  message: string;
}

// Dashboard types
export interface CategoryPerformance {
  id: string;
  name: string;
  color: string;
  icon: string;
  totalSold: number;
  objective: number | null;
  completionRate: number;
  status: 'success' | 'warning' | 'danger';
  subCategories: SubCategoryPerformance[];
  trend: 'up' | 'down' | 'stable';
}

export interface SubCategoryPerformance {
  id: string;
  name: string;
  code: string;
  totalSold: number;
}

export interface DashboardSummary {
  period: { year: number; month: number };
  categories: CategoryPerformance[];
  overall: {
    totalSold: number;
    totalObjective: number;
    completionRate: number;
  };
  alerts: UploadWarning[];
}

export interface DailyTrendPoint {
  date: string;
  [categoryName: string]: number | string;
}

export interface TopProduct {
  id: string;
  name: string;
  categoryName: string;
  color: string;
  totalSold: number;
}

export interface ActivityItem {
  id: string;
  type: 'upload' | 'update' | 'alert' | 'login' | 'create' | 'delete';
  message: string;
  timestamp: string;
  userId: string;
}

// Forms
export interface CategoryFormData {
  name: string;
  description: string;
  color: string;
  icon: string;
}

export interface SubCategoryFormData {
  categoryId: string;
  name: string;
  code: string;
  keywords: string[];
}

export interface ObjectiveFormData {
  categoryId: string;
  objectiveType: 'monthly' | 'yearly';
  year: number;
  month: number | null;
  targetValue: number;
}

export interface UserFormData {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

// Permissions
export const PERMISSIONS: Record<UserRole, string[]> = {
  admin: ['view_dashboard', 'upload_files', 'manage_categories', 'manage_objectives', 'manage_users', 'manage_settings', 'view_all_data'],
  manager: ['view_dashboard', 'upload_files', 'manage_objectives', 'view_all_data'],
  viewer: ['view_dashboard', 'view_all_data'],
};

export function hasPermission(role: UserRole, permission: string): boolean {
  return PERMISSIONS[role]?.includes(permission) ?? false;
}
