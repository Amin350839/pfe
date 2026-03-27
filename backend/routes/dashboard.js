const router = require('express').Router();
const Category = require('../models/Category');
const SubCategory = require('../models/SubCategory');
const Objective = require('../models/Objective');
const DailySale = require('../models/DailySale');
const UploadSession = require('../models/UploadSession');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// Cache pour améliorer les performances
let dashboardCache = {};
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Nettoyer le cache périodiquement
setInterval(() => {
    const now = Date.now();
    for (const key in dashboardCache) {
        if (now - dashboardCache[key].timestamp > CACHE_DURATION) {
            delete dashboardCache[key];
        }
    }
}, 60 * 1000);

// GET /api/dashboard/summary?year=2026&month=2&startDay=1&endDay=15
router.get('/summary', async (req, res, next) => {
    try {
        const { year, month, startDay, endDay } = req.query;
        if (!year || !month) {
            return res.status(400).json({ error: 'year et month sont requis' });
        }

        const y = Number(year);
        const m = Number(month);
        const daysInMonth = new Date(y, m, 0).getDate();
        const sd = startDay ? Number(startDay) : 1;
        const ed = endDay ? Number(endDay) : daysInMonth;

        const cacheKey = `${y}-${m}-${sd}-${ed}`;
        
        // Vérifier le cache
        const cached = dashboardCache[cacheKey];
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
            console.log(`📦 Cache hit pour ${cacheKey}`);
            return res.json(cached.data);
        }

        // Build date range
        const rangeDates = [];
        for (let d = sd; d <= ed; d++) {
            rangeDates.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
        }

        // Récupérer TOUTES les catégories qui ont des ventes (actives ou non)
        const salesWithCategories = await DailySale.aggregate([
            { $match: { saleDate: { $in: rangeDates } } },
            {
                $lookup: {
                    from: 'subcategories',
                    localField: 'subCategoryId',
                    foreignField: '_id',
                    as: 'subcat'
                }
            },
            { $unwind: '$subcat' },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'subcat.categoryId',
                    foreignField: '_id',
                    as: 'category'
                }
            },
            { $unwind: '$category' },
            {
                $group: {
                    _id: {
                        categoryId: '$category._id',
                        categoryName: '$category.name',
                        color: '$category.color',
                        icon: '$category.icon'
                    },
                    totalSold: { $sum: '$quantitySold' }
                }
            }
        ]);

        // Récupérer tous les objectifs pour ce mois
        const objectives = await Objective.find({
            objectiveType: 'monthly',
            year: y,
            month: m
        });

        const catPerfs = [];
        let totalSold = 0;
        let totalObjective = 0;

        // Collecter tous les IDs de catégories à traiter
        const categoryIdsToProcess = new Set();
        
        // Ajouter les catégories avec ventes
        for (const saleCat of salesWithCategories) {
            categoryIdsToProcess.add(saleCat._id.categoryId.toString());
        }
        
        // Ajouter les catégories avec objectifs
        for (const obj of objectives) {
            categoryIdsToProcess.add(obj.categoryId.toString());
        }

        // Pour chaque catégorie à traiter
        for (const catId of categoryIdsToProcess) {
            const saleCat = salesWithCategories.find(sc => sc._id.categoryId.toString() === catId);
            const obj = objectives.find(o => o.categoryId.toString() === catId);
            
            // Récupérer les infos de la catégorie
            let categoryInfo;
            if (saleCat) {
                categoryInfo = saleCat._id;
            } else if (obj) {
                const cat = await Category.findById(catId);
                if (cat) {
                    categoryInfo = {
                        categoryId: cat._id,
                        categoryName: cat.name,
                        color: cat.color,
                        icon: cat.icon
                    };
                }
            }
            
            if (!categoryInfo) continue;
            
            const catName = categoryInfo.categoryName;
            const sold = saleCat?.totalSold || 0;
            
            // Calculer l'objectif proratisé
            const fullObjVal = obj?.targetValue ?? null;
            const daysInRange = ed - sd + 1;
            const proRatedObj = fullObjVal && fullObjVal > 0
                ? Math.round((fullObjVal / daysInMonth) * daysInRange)
                : null;

            const rate = proRatedObj && proRatedObj > 0
                ? Math.round((sold / proRatedObj) * 10000) / 100
                : 0;

            // Récupérer les sous-catégories pour cette catégorie
            const subcats = await SubCategory.find({ categoryId: catId, isActive: true });
            const subTotals = {};
            
            for (const sc of subcats) {
                const scSales = await DailySale.aggregate([
                    { $match: { subCategoryId: sc._id, saleDate: { $in: rangeDates } } },
                    { $group: { _id: null, total: { $sum: '$quantitySold' } } }
                ]);
                subTotals[sc._id.toString()] = scSales[0]?.total || 0;
            }

            const subPerfs = subcats.map(sc => ({
                id: sc._id,
                name: sc.name,
                code: sc.code,
                totalSold: subTotals[sc._id.toString()] || 0
            }));

            // Calculer la tendance
            const prevMonth = m === 1 ? 12 : m - 1;
            const prevYear = m === 1 ? y - 1 : y;
            const prevPrefix = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
            const prevSales = await DailySale.aggregate([
                {
                    $match: {
                        subCategoryId: { $in: subcats.map(sc => sc._id) },
                        saleDate: { $regex: `^${prevPrefix}` }
                    }
                },
                { $group: { _id: null, total: { $sum: '$quantitySold' } } }
            ]);
            const prevSold = prevSales[0]?.total || 0;
            const trend = sold > prevSold ? 'up' : sold < prevSold ? 'down' : 'stable';

            catPerfs.push({
                id: catId,
                name: catName,
                color: categoryInfo.color || '#3B82F6',
                icon: categoryInfo.icon || 'package',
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

        // Trier les catégories par total vendu (décroissant)
        catPerfs.sort((a, b) => b.totalSold - a.totalSold);

        // Récupérer les alertes des sessions d'upload
        const alerts = [];
        const sessions = await UploadSession.find().sort({ createdAt: -1 }).limit(10);
        for (const s of sessions) {
            for (const w of s.warnings) {
                const warningObj = w.toObject ? w.toObject() : w;
                warningObj.sessionId = s._id;
                alerts.push(warningObj);
            }
        }

        const result = {
            period: { year: y, month: m },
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

        // Mettre en cache
        dashboardCache[cacheKey] = {
            data: result,
            timestamp: Date.now()
        };

        res.json(result);
    } catch (err) {
        console.error('Erreur dashboard summary:', err);
        next(err);
    }
});

// GET /api/dashboard/trend?year=2026&month=2&startDay=1&endDay=15
router.get('/trend', async (req, res, next) => {
    try {
        const { year, month, startDay, endDay } = req.query;
        const y = Number(year);
        const m = Number(month);
        const daysInMonth = new Date(y, m, 0).getDate();
        const sd = startDay ? Number(startDay) : 1;
        const ed = endDay ? Number(endDay) : daysInMonth;

        // Récupérer toutes les catégories qui ont des ventes
        const categoriesWithSales = await DailySale.aggregate([
            { $match: { saleDate: { $regex: `^${y}-${String(m).padStart(2, '0')}` } } },
            {
                $lookup: {
                    from: 'subcategories',
                    localField: 'subCategoryId',
                    foreignField: '_id',
                    as: 'subcat'
                }
            },
            { $unwind: '$subcat' },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'subcat.categoryId',
                    foreignField: '_id',
                    as: 'category'
                }
            },
            { $unwind: '$category' },
            { $group: { _id: '$category.name' } }
        ]);

        const categoryNames = categoriesWithSales.map(c => c._id);
        const trend = [];

        for (let d = sd; d <= ed; d++) {
            const ds = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            
            const point = { date: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}` };
            
            for (const catName of categoryNames) {
                const result = await DailySale.aggregate([
                    { $match: { saleDate: ds } },
                    {
                        $lookup: {
                            from: 'subcategories',
                            localField: 'subCategoryId',
                            foreignField: '_id',
                            as: 'subcat'
                        }
                    },
                    { $unwind: '$subcat' },
                    {
                        $lookup: {
                            from: 'categories',
                            localField: 'subcat.categoryId',
                            foreignField: '_id',
                            as: 'category'
                        }
                    },
                    { $unwind: '$category' },
                    { $match: { 'category.name': catName } },
                    { $group: { _id: null, total: { $sum: '$quantitySold' } } }
                ]);
                point[catName] = result[0]?.total || 0;
            }
            
            if (Object.keys(point).length > 1) {
                trend.push(point);
            }
        }

        res.json(trend);
    } catch (err) {
        next(err);
    }
});

// GET /api/dashboard/top-products?year=2026&month=2&startDay=1&endDay=15&limit=6
router.get('/top-products', async (req, res, next) => {
    try {
        const { year, month, startDay, endDay, limit: lim } = req.query;
        const y = Number(year);
        const m = Number(month);
        const daysInMonth = new Date(y, m, 0).getDate();
        const sd = startDay ? Number(startDay) : 1;
        const ed = endDay ? Number(endDay) : daysInMonth;
        const limitNum = parseInt(lim) || 6;

        const rangeDates = [];
        for (let d = sd; d <= ed; d++) {
            rangeDates.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
        }

        // Récupérer les top produits
        const topProducts = await DailySale.aggregate([
            { $match: { saleDate: { $in: rangeDates } } },
            {
                $lookup: {
                    from: 'subcategories',
                    localField: 'subCategoryId',
                    foreignField: '_id',
                    as: 'subcat'
                }
            },
            { $unwind: '$subcat' },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'subcat.categoryId',
                    foreignField: '_id',
                    as: 'category'
                }
            },
            { $unwind: '$category' },
            {
                $group: {
                    _id: {
                        productId: '$subcat._id',
                        productName: '$subcat.name',
                        categoryName: '$category.name',
                        color: '$category.color'
                    },
                    totalSold: { $sum: '$quantitySold' }
                }
            },
            { $sort: { totalSold: -1 } },
            { $limit: limitNum }
        ]);

        const products = topProducts.map(p => ({
            id: p._id.productId,
            name: p._id.productName,
            categoryName: p._id.categoryName,
            color: p._id.color || '#888',
            totalSold: p.totalSold
        }));

        res.json(products);
    } catch (err) {
        next(err);
    }
});

// GET /api/dashboard/monthly-trend?year=2026&monthsBack=6
router.get('/monthly-trend', async (req, res, next) => {
    try {
        const y = Number(req.query.year) || new Date().getFullYear();
        const monthsBack = parseInt(req.query.monthsBack) || 6;
        const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

        const result = [];

        for (let i = monthsBack - 1; i >= 0; i--) {
            const date = new Date(y, new Date().getMonth() - i, 1);
            const curYear = date.getFullYear();
            const curMonth = date.getMonth() + 1;
            const prefix = `${curYear}-${String(curMonth).padStart(2, '0')}`;

            // Récupérer toutes les ventes du mois
            const total = await DailySale.aggregate([
                { $match: { saleDate: { $regex: `^${prefix}` } } },
                { $group: { _id: null, total: { $sum: '$quantitySold' } } }
            ]);
            
            // Récupérer tous les objectifs du mois
            const objectives = await Objective.find({
                objectiveType: 'monthly',
                year: curYear,
                month: curMonth
            });
            const target = objectives.reduce((sum, obj) => sum + (obj.targetValue || 0), 0);

            result.push({
                month: monthNames[curMonth - 1],
                total: total[0]?.total || 0,
                target: target || 550
            });
        }

        res.json(result);
    } catch (err) {
        next(err);
    }
});

// GET /api/dashboard/available-months
router.get('/available-months', async (req, res, next) => {
    try {
        const monthNames = [
            'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
            'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
        ];
        const monthSet = new Set();

        // From daily sales
        const saleDates = await DailySale.distinct('saleDate');
        for (const d of saleDates) {
            const parts = d.split('-');
            if (parts.length >= 2) monthSet.add(`${parts[0]}-${parts[1]}`);
        }

        // From objectives
        const objectives = await Objective.find({ objectiveType: 'monthly', month: { $ne: null } });
        for (const obj of objectives) {
            monthSet.add(`${obj.year}-${String(obj.month).padStart(2, '0')}`);
        }

        // Always include current month
        const now = new Date();
        monthSet.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);

        const sorted = Array.from(monthSet).sort().reverse();

        const result = sorted.map(val => {
            const [y, m] = val.split('-').map(Number);
            return {
                value: val,
                label: `${monthNames[m - 1]} ${y}`,
                year: y,
                month: m
            };
        });

        res.json(result);
    } catch (err) {
        next(err);
    }
});

module.exports = router;