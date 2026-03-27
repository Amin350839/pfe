import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create a new workbook
const wb = XLSX.utils.book_new();

// May 2026 data
const year = 2026;
const month = 5; // May
const monthStr = String(month).padStart(2, '0');
const daysInMonth = 31; // March has 31 days

// Create headers: Product + all days of May
const headers = ['Produit'];
for (let d = 1; d <= daysInMonth; d++) {
  const dateStr = `${String(d).padStart(2, '0')}/${monthStr}`;
  headers.push(dateStr);
}

// Product data
const products = [
  'CLE 3G',
  'CLE 4G',
  'CLE 5G',
  'BOX 3G',
  'BOX 4G',
  'BOX 5G',
  'MODEM Standard',
  'MODEM Pro'
];

// Generate sample data with realistic sales patterns
const data = [headers];

for (const product of products) {
  const row = [product];
  
  for (let d = 1; d <= daysInMonth; d++) {
    // Create realistic sales patterns:
    // - Higher sales on weekens (Fridays/Saturdays)
    // - Random variations
    // - Some products sell more than others
    const dayOfWeek = new Date(year, month - 1, d).getDay();
    const baseQuantity = Math.floor(Math.random() * 12) + 2; // 2-14
    
    let quantity = baseQuantity;
    
    // Boost for weekends (5=Friday, 6=Saturday, 0=Sunday)
    if ([5, 6, 0].includes(dayOfWeek)) {
      quantity = Math.floor(quantity * 1.3) + Math.floor(Math.random() * 3);
    }
    
    // Add product-specific variations
    if (product.includes('CLE')) {
      quantity = Math.floor(quantity * 1.2);
    } else if (product.includes('MODEM')) {
      quantity = Math.floor(quantity * 0.7);
    }
    
    row.push(Math.max(1, Math.round(quantity)));
  }
  
  data.push(row);
}

// Create worksheet
const ws = XLSX.utils.aoa_to_sheet(data);

// Set column widths
ws['!cols'] = [
  { wch: 18 }, // Product column
  ...Array(daysInMonth).fill({ wch: 8 }) // Date columns
];

// Add some basic formatting
// Header row styling (if supported)
for (let col = 0; col <= daysInMonth; col++) {
  const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
  if (ws[cellAddress]) {
    ws[cellAddress].s = {
      font: { bold: true, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '4472C4' } },
      alignment: { horizontal: 'center' }
    };
  }
}

XLSX.utils.book_append_sheet(wb, ws, `Mai_2026`);

// Save to desktop
const desktopPath = path.join(
  'c:\\Users\\Werghi Amine\\Desktop\\pfe\\mr mohamed',
  'ventes_mai_2026.xlsx'
);

XLSX.writeFile(wb, desktopPath);

console.log('✅ Excel file created successfully!');
console.log(`📁 Location: ${desktopPath}`);
console.log(`📊 Rows: ${data.length} (1 header + ${data.length - 1} products)`);
console.log(`📅 Period: May 1-31, 2026`);
console.log(`📦 Products: ${products.join(', ')}`);
