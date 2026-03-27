import XLSX from 'xlsx';

export interface ParsedSale {
  date: string; // YYYY-MM-DD
  product: string;
  quantity: number;
}

export interface ParsedMonth {
  month: number; // 1-12
  year: number;
  sales: ParsedSale[];
}

export interface ExcelParseResult {
  success: boolean;
  error?: string;
  months: { [key: string]: ParsedMonth[] };
  totalRecords: number;
  warnings: string[];
  productMap: { [product: string]: string }; // product -> category mapping
}

/**
 * Parse month name (full or abbreviated) to month number
 */
export function parseMonthName(monthStr: string): number | null {
  const str = monthStr.trim().toLowerCase();
  
  const monthMap: { [key: string]: number } = {
    // English
    'january': 1, 'jan': 1,
    'february': 2, 'feb': 2,
    'march': 3, 'mar': 3,
    'april': 4, 'apr': 4,
    'may': 5,
    'june': 6, 'jun': 6,
    'july': 7, 'jul': 7,
    'august': 8, 'aug': 8,
    'september': 9, 'sep': 9, 'sept': 9,
    'october': 10, 'oct': 10,
    'november': 11, 'nov': 11,
    'december': 12, 'dec': 12,
    // French
    'janvier': 1,
    'février': 2,
    'mars': 3,
    'avril': 4,
    'mai': 5,
    'juin': 6,
    'juillet': 7,
    'août': 8,
    'septembre': 9,
    'octobre': 10,
    'novembre': 11,
    'décembre': 12,
  };
  
  return monthMap[str] || null;
}

/**
 * Parse date from various formats
 * Supports: DD/MM, D-MonthName, DD/MM/YYYY, YYYY-MM-DD, and Excel numeric dates
 */
export function parseDateCell(value: any): { isoDate: string; month: number; year: number } | null {
  if (value === null || value === undefined) return null;

  const currentYear = new Date().getFullYear();

  // Handle Excel numeric dates
  if (typeof value === 'number') {
    if (value > 30000 && value < 60000) {
      const dateObj = new Date((value - 25569) * 86400 * 1000);
      if (!isNaN(dateObj.getTime())) {
        const year = dateObj.getFullYear();
        const month = dateObj.getMonth() + 1;
        const day = dateObj.getDate();
        const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return { isoDate, month, year };
      }
    }
    return null;
  }

  const str = String(value).trim();
  if (!str) return null;

  // Format: D-MonthName (e.g., "1-Jun", "15-March")
  let match = str.match(/^(\d{1,2})\s*[/-]\s*([A-Za-z]+)$/);
  if (match) {
    const day = parseInt(match[1], 10);
    const monthName = parseMonthName(match[2]);
    if (day >= 1 && day <= 31 && monthName) {
      const isoDate = `${currentYear}-${String(monthName).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate, month: monthName, year: currentYear };
    }
  }

  // Format: DD/MM
  match = str.match(/^(\d{1,2})[/\-.](\d{1,2})$/);
  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const isoDate = `${currentYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate, month, year: currentYear };
    }
  }

  // Format: DD/MM/YYYY
  match = str.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    let year = parseInt(match[3], 10);
    if (year < 100) year += 2000;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate, month, year };
    }
  }

  // Format: YYYY-MM-DD
  match = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const day = parseInt(match[3], 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate, month, year };
    }
  }

  return null;
}

/**
 * Detect product category from product name
 * Usually the first word (e.g., "CLE 3G" -> "CLE")
 */
export function detectProductCategory(productName: string): string {
  const words = productName.trim().split(/[\s\-_]/);
  return words[0] || 'OTHER';
}

/**
 * Parse quantity safely
 */
export function parseQuantity(value: any): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return Math.max(0, Math.round(value));
  
  const cleaned = String(value).replace(/[^\d.\-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.max(0, Math.round(num));
}

/**
 * Main Excel parser function
 */
export async function parseExcelFile(file: File): Promise<ExcelParseResult> {
  try {
    // Read file as array buffer
    const arrayBuffer = await file.arrayBuffer();
    const uintArray = new Uint8Array(arrayBuffer);
    
    // Parse with XLSX
    const workbook = XLSX.read(uintArray, { type: 'array', raw: true });
    
    // Use first sheet
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return {
        success: false,
        error: 'Le fichier est vide ou ne contient pas de feuilles',
        months: {},
        totalRecords: 0,
        warnings: [],
        productMap: {}
      };
    }

    const worksheet = workbook.Sheets[sheetName];
    const rawData = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      raw: true,
      defval: null,
    }) as any[][];

    if (!rawData || rawData.length < 2) {
      return {
        success: false,
        error: 'Le fichier doit contenir au moins une ligne de produits',
        months: {},
        totalRecords: 0,
        warnings: [],
        productMap: {}
      };
    }

    console.log('📊 Raw data from XLSX:', rawData.slice(0, 3));

    // Parse header row to extract dates
    const headerRow = rawData[0];
    const dateColumns: Array<{ colIndex: number; isoDate: string; month: number; year: number }> = [];

    for (let col = 1; col < headerRow.length; col++) {
      const cellValue = headerRow[col];
      if (cellValue === null || cellValue === undefined) continue;
      
      const parsed = parseDateCell(cellValue);
      if (parsed) {
        dateColumns.push({ colIndex: col, ...parsed });
      }
    }

    console.log('📅 Date columns found:', dateColumns.length);

    if (dateColumns.length === 0) {
      return {
        success: false,
        error: 'Aucune date valide trouvée dans la première ligne',
        months: {},
        totalRecords: 0,
        warnings: [],
        productMap: {}
      };
    }

    // Group by month
    const monthsMap: { [key: string]: { month: number; year: number; sales: ParsedSale[] } } = {};
    const productMap: { [product: string]: string } = {};
    const warnings: string[] = [];
    let totalRecords = 0;

    // Process each data row
    for (let row = 1; row < rawData.length; row++) {
      const rowData = rawData[row];
      if (!rowData || !rowData[0]) continue;

      const productName = String(rowData[0]).trim();
      if (!productName || productName.toLowerCase() === 'nan') continue;

      const category = detectProductCategory(productName);
      productMap[productName] = category;

      console.log(`📦 Processing product: ${productName}`);

      // Process each date column
      for (const dateCol of dateColumns) {
        const cellValue = rawData[row][dateCol.colIndex];
        const quantity = parseQuantity(cellValue);

        if (quantity === 0) continue; // Skip zero quantities

        const monthKey = `${dateCol.year}-${String(dateCol.month).padStart(2, '0')}`;
        
        if (!monthsMap[monthKey]) {
          monthsMap[monthKey] = {
            month: dateCol.month,
            year: dateCol.year,
            sales: []
          };
        }

        monthsMap[monthKey].sales.push({
          date: dateCol.isoDate,
          product: productName,
          quantity
        });

        totalRecords++;
      }
    }

    console.log('✅ Total records parsed:', totalRecords);

    if (totalRecords === 0) {
      return {
        success: false,
        error: 'Aucune quantité valide trouvée dans les données',
        months: {},
        totalRecords: 0,
        warnings,
        productMap
      };
    }

    // Convert to required format
    const months: { [key: string]: ParsedMonth[] } = {};
    for (const monthKey in monthsMap) {
      const monthData = monthsMap[monthKey];
      const displayKey = `${monthData.year}-${String(monthData.month).padStart(2, '0')}`;
      
      if (!months[displayKey]) {
        months[displayKey] = [];
      }
      
      months[displayKey].push(monthData);
    }

    console.log('📊 Months parsed:', Object.keys(months));

    return {
      success: true,
      months,
      totalRecords,
      warnings,
      productMap
    };
  } catch (error) {
    console.error('❌ Error parsing Excel file:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la lecture du fichier',
      months: {},
      totalRecords: 0,
      warnings: [],
      productMap: {}
    };
  }
}
