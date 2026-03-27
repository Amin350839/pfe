const router = require('express').Router();
const DailySale = require('../models/DailySale');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/daily-sales?year=2026&month=2
router.get('/', async (req, res, next) => {
    try {
        const { year, month, limit } = req.query;
        let query = {};

        if (year && month) {
            const prefix = `${year}-${String(month).padStart(2, '0')}`;
            query = { saleDate: { $regex: `^${prefix}` } };
        }

        const sales = await DailySale.find(query)
            .sort({ saleDate: -1 })
            .limit(parseInt(limit) || 1000);

        res.json(sales);
    } catch (err) {
        next(err);
    }
});

// DELETE /api/daily-sales/month?year=2026&month=2
router.delete('/month', async (req, res, next) => {
    try {
        const { year, month } = req.query;
        if (!year || !month) {
            return res.status(400).json({ error: 'year et month sont requis' });
        }
        const prefix = `${year}-${String(month).padStart(2, '0')}`;
        const result = await DailySale.deleteMany({
            saleDate: { $regex: `^${prefix}` },
        });
        console.log(`🗑️ Suppression: ${result.deletedCount} ventes supprimées pour ${prefix}`);
        res.json({ deleted: result.deletedCount });
    } catch (err) {
        next(err);
    }
});

module.exports = router;