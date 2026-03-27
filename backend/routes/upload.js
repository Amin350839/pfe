const router = require('express').Router();
const multer = require('multer');
const XLSX = require('xlsx');
const SubCategory = require('../models/SubCategory');
const DailySale = require('../models/DailySale');
const UploadSession = require('../models/UploadSession');
const Category = require('../models/Category');
const Activity = require('../models/Activity');
const { verifyToken, requireRole } = require('../middleware/auth');

// Configure multer for memory storage (max 10MB)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const ext = file.originalname.toLowerCase();
        if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
            cb(null, true);
        } else {
            cb(new Error('Format non supporté. Utilisez .xlsx ou .xls'));
        }
    },
});

router.use(verifyToken);

// GET /api/upload/sessions
router.get('/sessions', async (req, res, next) => {
    try {
        const sessions = await UploadSession.find().sort({ createdAt: -1 });
        res.json(sessions);
    } catch (err) {
        next(err);
    }
});

// POST /api/upload/process
router.post(
    '/process',
    requireRole('admin', 'manager'),
    upload.single('file'),
    async (req, res, next) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'Aucun fichier fourni' });
            }

            const filename = req.file.originalname;
            const buffer = req.file.buffer;
            const userId = req.user._id;

            const result = await processExcelFile(buffer, filename, userId);
            res.json(result);
        } catch (err) {
            next(err);
        }
    }
);

// GET /api/upload/sample-excel
router.get('/sample-excel', async (req, res, next) => {
    try {
        const wb = XLSX.utils.book_new();
        const currentYear = new Date().getFullYear();
        const month = new Date().getMonth() + 1;
        const monthStr = String(month).padStart(2, '0');
        const daysInMonth = new Date(currentYear, month, 0).getDate();
        const sampleDays = Math.min(daysInMonth, 15);

        const headers = ['Produit'];
        for (let d = 1; d <= sampleDays; d++) {
            headers.push(`${String(d).padStart(2, '0')}/${monthStr}`);
        }

        const activeSubs = await SubCategory.find({ isActive: true });
        const products =
            activeSubs.length > 0
                ? activeSubs.map((sc) => sc.name)
                : ['CLE 3G', 'CLE 4G', 'CLE 5G', 'BOX 3G', 'BOX 4G', 'BOX 5G', 'MODEM Standard', 'MODEM Pro'];

        const data = [headers];
        for (const product of products) {
            const row = [product];
            for (let d = 1; d <= sampleDays; d++) {
                row.push(Math.floor(Math.random() * 10) + 1);
            }
            data.push(row);
        }

        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 22 }, ...Array(sampleDays).fill({ wch: 8 })];
        XLSX.utils.book_append_sheet(wb, ws, `Ventes_${monthStr}_${currentYear}`);

        const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=exemple_ventes_salespulse.xlsx');
        res.send(buf);
    } catch (err) {
        next(err);
    }
});

// POST /api/upload/dismiss-warning
router.post('/dismiss-warning', async (req, res, next) => {
    try {
        const { sessionId, warningId } = req.body;
        if (!sessionId || !warningId) {
            return res.status(400).json({ error: 'sessionId et warningId requis' });
        }

        const session = await UploadSession.findById(sessionId);
        if (!session) {
            return res.status(404).json({ error: 'Session non trouvée' });
        }

        session.warnings = session.warnings.filter(w => w._id.toString() !== warningId);
        await session.save();

        res.json({ message: 'Alerte supprimée', sessionId });
    } catch (err) {
        next(err);
    }
});

// ── Excel Processing Logic (CORRIGÉE) ──

async function processExcelFile(buffer, filename, userId) {
    const warnings = [];
    const unknownProducts = [];
    const matchedProducts = [];

    console.log(`📥 Traitement du fichier: ${filename}`);

    // Read the workbook
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        raw: true,
        defval: null,
    });

    console.log(`📊 Lignes lues: ${rawData?.length || 0}`);

    if (!rawData || rawData.length < 2) {
        const session = await UploadSession.create({
            filename,
            fileHash: String(Date.now()),
            totalRecords: 0,
            status: 'error',
            errors: [{ type: 'EMPTY_FILE', message: 'Le fichier est vide ou ne contient pas assez de données' }],
            uploadedBy: userId,
        });
        return { session: session.toJSON(), warnings, recordsAdded: 0, unknownProducts, matchedProducts, structuredData: [] };
    }

    // Extract dates from header row
    const headerRow = rawData[0];
    const dateColumns = [];

    for (let col = 1; col < headerRow.length; col++) {
        const cellValue = headerRow[col];
        if (cellValue === null || cellValue === undefined) continue;
        const parsed = parseDate(cellValue);
        if (parsed) {
            dateColumns.push({ colIndex: col, date: parsed.isoDate, dateObj: parsed.dateObj });
        }
    }

    console.log(`📅 Colonnes de dates trouvées: ${dateColumns.length}`);

    if (dateColumns.length === 0) {
        warnings.push({
            type: 'MISSING_DAYS',
            message: "Aucune date valide trouvée dans la première ligne.",
            dates: [],
        });
        const session = await UploadSession.create({
            filename,
            fileHash: String(Date.now()),
            totalRecords: 0,
            status: 'error',
            warnings,
            errors: [{ type: 'INVALID_FORMAT', message: "Aucune date trouvée dans la ligne d'en-tête" }],
            uploadedBy: userId,
        });
        return { session: session.toJSON(), warnings, recordsAdded: 0, unknownProducts, matchedProducts, structuredData: [] };
    }

    dateColumns.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
    const startDate = dateColumns[0].date;
    const endDate = dateColumns[dateColumns.length - 1].date;
    const year = dateColumns[0].dateObj.getFullYear();
    const month = dateColumns[0].dateObj.getMonth() + 1;

    console.log(`📅 Période détectée: ${startDate} → ${endDate}`);

    // Get existing dates for overlap detection
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const existingSales = await DailySale.find({ saleDate: { $regex: `^${prefix}` } });
    const existingDates = new Set(existingSales.map((s) => s.saleDate));
    console.log(`📊 Données existantes pour ${prefix}: ${existingDates.size} jours`);

    // Get all active subcategories for keyword matching
    let allSubCats = await SubCategory.find({ isActive: true });
    let allCategories = await Category.find({ isActive: true });

    // Cache to prevent duplicate creation in the same request
    const createdCategoriesCache = new Map();
    const createdSubCatsCache = new Map();

    // Helper to find or create category
    async function findOrCreateCategory(name) {
        const normalizedName = name.toUpperCase().trim();

        let category = allCategories.find(c => c.name.toUpperCase() === normalizedName);
        if (category) return category;

        if (createdCategoriesCache.has(normalizedName)) return createdCategoriesCache.get(normalizedName);

        const defaultColors = ['#3B82F6', '#10B981', '#F97316', '#8B5CF6', '#EF4444', '#EC4899'];
        const totalCats = allCategories.length + createdCategoriesCache.size;
        const color = totalCats < defaultColors.length ? defaultColors[totalCats] : '#' + Math.floor(Math.random() * 16777215).toString(16);

        category = await Category.create({
            name: name,
            description: `Auto-generated from upload`,
            icon: 'package',
            color: color
        });

        allCategories.push(category);
        createdCategoriesCache.set(normalizedName, category);
        console.log(`✨ Catégorie créée: "${name}"`);
        return category;
    }

    // Helper to find or create subcategory
    async function findOrCreateSubCategory(productName) {
        const normalized = productName.toLowerCase().trim();
        
        let matchedSubCat = allSubCats.find((sc) =>
            sc.keywords.some((kw) => normalized.includes(kw) || kw.includes(normalized))
        );
        if (matchedSubCat) return matchedSubCat;

        if (createdSubCatsCache.has(normalized)) return createdSubCatsCache.get(normalized);

        const firstWord = productName.split(' ')[0];
        const categoryName = firstWord.length > 2 ? firstWord : "AUTRES";

        const category = await findOrCreateCategory(categoryName);

        matchedSubCat = await SubCategory.create({
            categoryId: category._id,
            name: productName,
            code: productName.toUpperCase().replace(/[^A-Z0-9]/g, '_'),
            keywords: [normalized],
            isActive: true
        });

        allSubCats.push(matchedSubCat);
        createdSubCatsCache.set(normalized, matchedSubCat);
        console.log(`✨ Sous-catégorie créée: "${productName}" → ${category.name}`);
        return matchedSubCat;
    }

    // Process each data row
    const newSales = [];
    const overlapDates = new Set();
    const newDatesSet = new Set();
    let validSalesCount = 0;

    for (let row = 1; row < rawData.length; row++) {
        const rowData = rawData[row];
        if (!rowData || !rowData[0]) continue;

        const productName = String(rowData[0]).trim();
        if (!productName || productName.toLowerCase() === 'nan') continue;

        const matchedSubCat = await findOrCreateSubCategory(productName);

        if (!matchedProducts.includes(productName)) matchedProducts.push(productName);

        for (const dateCol of dateColumns) {
            const cellValue = rawData[row][dateCol.colIndex];
            const quantity = parseQuantity(cellValue);

            // SKIP zero quantities (IMPORTANT FIX)
            if (quantity === 0) continue;

            validSalesCount++;

            // Check for overlap with existing data
            if (existingDates.has(dateCol.date)) {
                overlapDates.add(dateCol.date);
                console.log(`⚠️ Overlap détecté: ${productName} le ${dateCol.date}`);
                continue;
            }

            newDatesSet.add(dateCol.date);
            newSales.push({
                saleDate: dateCol.date,
                subCategoryId: matchedSubCat._id,
                quantitySold: quantity,
                uploadSessionId: null // Will be set after session creation
            });
        }
    }

    console.log(`📊 Ventes valides trouvées: ${validSalesCount}`);
    console.log(`📊 Nouvelles ventes à insérer: ${newSales.length}`);
    console.log(`📊 Jours en overlap: ${overlapDates.size}`);

    // Generate warnings
    if (createdSubCatsCache.size > 0) {
        const createdNames = Array.from(createdSubCatsCache.keys());
        warnings.push({
            type: 'AUTO_CREATED_PRODUCTS',
            message: `${createdSubCatsCache.size} nouveau(x) produit(s) créé(s): ${createdNames.slice(0, 5).join(', ')}${createdNames.length > 5 ? '...' : ''}`,
            products: createdNames,
        });
    }

    if (overlapDates.size > 0) {
        const sorted = Array.from(overlapDates).sort();
        warnings.push({
            type: 'OVERLAP_WITH_EXISTING',
            message: `${overlapDates.size} jour(s) déjà existant(s) (non écrasés)`,
            dates: sorted.slice(0, 10),
        });
    }

    // Missing days detection
    const allDates = new Set([...existingDates, ...newDatesSet]);
    const daysInMonth = new Date(year, month, 0).getDate();
    const missingDays = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const ds = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (!allDates.has(ds)) missingDays.push(ds);
    }
    if (missingDays.length > 0 && missingDays.length < daysInMonth) {
        warnings.push({
            type: 'MISSING_DAYS',
            message: `${missingDays.length} jour(s) manquant(s)`,
            dates: missingDays.slice(0, 10),
        });
    }

    // Duplicate dates in file detection
    const dateOccurrences = {};
    for (const dc of dateColumns) {
        dateOccurrences[dc.date] = (dateOccurrences[dc.date] || 0) + 1;
    }
    const duplicates = Object.entries(dateOccurrences)
        .filter(([, c]) => c > 1)
        .map(([d]) => d);
    if (duplicates.length > 0) {
        warnings.push({
            type: 'DUPLICATE_DAYS',
            message: `Dates en double dans le fichier`,
            dates: duplicates,
        });
    }

    // Create upload session first
    const session = await UploadSession.create({
        filename,
        fileHash: String(Date.now()),
        dateRangeStart: startDate,
        dateRangeEnd: endDate,
        totalRecords: newSales.length,
        status: newSales.length > 0 ? 'completed' : 'error',
        warnings,
        errors: [],
        uploadedBy: userId,
    });

    // DECLARER salesWithSessionId ICI (en dehors du bloc if)
    let salesWithSessionId = [];

    // Bulk insert with detailed error handling
    let recordsAdded = 0;
    if (newSales.length > 0) {
        // Attach session ID to each sale
        salesWithSessionId = newSales.map(sale => ({
            ...sale,
            uploadSessionId: session._id
        }));

        try {
            console.log(`💾 Insertion de ${salesWithSessionId.length} ventes dans dailysales...`);
            const result = await DailySale.insertMany(salesWithSessionId, { ordered: false });
            recordsAdded = result.length;
            console.log(`✅ ${recordsAdded} ventes insérées avec succès`);
        } catch (err) {
            console.error('❌ Erreur insertMany:', err);
            
            // Handle bulk write errors
            if (err.code === 11000 || err.name === 'BulkWriteError') {
                if (err.insertedDocs) {
                    recordsAdded = err.insertedDocs.length;
                    console.log(`⚠️ ${recordsAdded} ventes ont été insérées malgré les doublons`);
                }
                if (err.writeErrors) {
                    console.log(`⚠️ ${err.writeErrors.length} doublons ignorés`);
                }
            } else {
                console.error('Erreur inattendue:', err.message);
                // Update session status to error
                session.status = 'error';
                session.errors = [{ type: 'PROCESSING_ERROR', message: err.message }];
                await session.save();
            }
        }
    }

    // Update session with actual records added
    if (recordsAdded !== newSales.length) {
        session.totalRecords = recordsAdded;
        if (recordsAdded === 0 && newSales.length > 0) {
            session.status = 'error';
            session.errors.push({ type: 'PROCESSING_ERROR', message: 'Aucune vente n\'a pu être insérée' });
        }
        await session.save();
    }

    await Activity.create({
        type: 'upload',
        message: `Fichier "${filename}" traité: ${recordsAdded} enregistrements ajoutés, ${matchedProducts.length} produits reconnus`,
        userId,
    });

    console.log(`🏁 Upload terminé: ${recordsAdded} enregistrements ajoutés`);

    // Build structured data for preview
    const monthNamesMap = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    const monthDataMap = new Map();
    const monthDatesMap = new Map();

    // UTILISER salesWithSessionId ici (maintenant définie)
    for (const sale of salesWithSessionId) {
        const dateObj = new Date(sale.saleDate);
        const monthLabel = `${monthNamesMap[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
        const dateDisplay = `${String(dateObj.getDate()).padStart(2, '0')}/${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
        
        const subCat = allSubCats.find(sc => sc._id.toString() === sale.subCategoryId.toString());
        const category = subCat ? allCategories.find(c => c._id.toString() === subCat.categoryId.toString()) : null;
        const catName = category?.name || 'AUTRES';
        
        if (!monthDatesMap.has(monthLabel)) monthDatesMap.set(monthLabel, new Set());
        monthDatesMap.get(monthLabel).add(dateDisplay);
        
        if (!monthDataMap.has(monthLabel)) monthDataMap.set(monthLabel, new Map());
        const catMap = monthDataMap.get(monthLabel);
        if (!catMap.has(catName)) catMap.set(catName, new Map());
        const prodMap = catMap.get(catName);
        if (!prodMap.has(subCat?.name)) prodMap.set(subCat?.name, new Map());
        prodMap.get(subCat?.name).set(dateDisplay, sale.quantitySold);
    }

    const structuredData = [];
    for (const [monthLabel, catMap] of monthDataMap.entries()) {
        const categories = [];
        for (const [catName, prodMap] of catMap.entries()) {
            const products = [];
            for (const [prodName, dateMap] of prodMap.entries()) {
                const values = {};
                for (const [dateDisplay, qty] of dateMap.entries()) {
                    values[dateDisplay] = qty;
                }
                products.push({ name: prodName, values });
            }
            products.sort((a, b) => a.name.localeCompare(b.name));
            categories.push({ categoryName: catName, products });
        }
        categories.sort((a, b) => a.categoryName.localeCompare(b.categoryName));
        structuredData.push({
            month: monthLabel,
            categories,
            dates: Array.from(monthDatesMap.get(monthLabel))
        });
    }

    return {
        session: session.toJSON(),
        warnings,
        recordsAdded,
        unknownProducts,
        matchedProducts,
        structuredData,
    };
}

// ── Date Parsing ──

function parseDate(value) {
    if (value === null || value === undefined) return null;

    if (typeof value === 'number') {
        if (value > 30000 && value < 60000) {
            const dateObj = new Date((value - 25569) * 86400 * 1000);
            if (!isNaN(dateObj.getTime())) {
                const iso = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
                return { isoDate: iso, dateObj };
            }
        }
        return null;
    }

    const str = String(value).trim();
    if (!str) return null;
    const currentYear = new Date().getFullYear();

    // D-MonthName (e.g., "1-Jun", "15-March")
    let match = str.match(/^(\d{1,2})\s*[/-]\s*([A-Za-z]+)$/);
    if (match) {
        const day = parseInt(match[1], 10);
        const monthName = parseMonthName(match[2]);
        if (day >= 1 && day <= 31 && monthName) {
            const dateObj = new Date(currentYear, monthName - 1, day);
            const iso = `${currentYear}-${String(monthName).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            return { isoDate: iso, dateObj };
        }
    }

    // DD/MM
    match = str.match(/^(\d{1,2})[/\-.]+(\d{1,2})$/);
    if (match) {
        const day = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
            const dateObj = new Date(currentYear, month - 1, day);
            const iso = `${currentYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            return { isoDate: iso, dateObj };
        }
    }

    // DD/MM/YYYY
    match = str.match(/^(\d{1,2})[/\-.]+(\d{1,2})[/\-.]+(\d{2,4})$/);
    if (match) {
        const day = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        let year = parseInt(match[3], 10);
        if (year < 100) year += 2000;
        if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
            const dateObj = new Date(year, month - 1, day);
            const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            return { isoDate: iso, dateObj };
        }
    }

    // YYYY-MM-DD
    match = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (match) {
        const year = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        const day = parseInt(match[3], 10);
        if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
            const dateObj = new Date(year, month - 1, day);
            const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            return { isoDate: iso, dateObj };
        }
    }

    return null;
}

function parseMonthName(monthStr) {
    const str = monthStr.trim().toLowerCase();
    const monthMap = {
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

function parseQuantity(value) {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return Math.max(0, Math.round(value));
    const cleaned = String(value).replace(/[^\d.\-]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : Math.max(0, Math.round(num));
}

module.exports = router;