const router = require('express').Router();
const SubCategory = require('../models/SubCategory');
const DailySale = require('../models/DailySale');
const Activity = require('../models/Activity');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/subcategories
router.get('/', async (req, res, next) => {
    try {
        const filter = {};
        if (req.query.categoryId) filter.categoryId = req.query.categoryId;
        if (req.query.active === 'true') filter.isActive = true;
        const subcategories = await SubCategory.find(filter).sort({ name: 1 });
        res.json(subcategories);
    } catch (err) {
        next(err);
    }
});

// POST /api/subcategories
router.post('/', requireRole('admin'), async (req, res, next) => {
    try {
        const { categoryId, name, code, keywords } = req.body;
        if (!categoryId || !name || !code) {
            return res.status(400).json({ error: 'categoryId, nom et code sont requis' });
        }

        const subcategory = await SubCategory.create({
            categoryId, name, code,
            keywords: (keywords || []).map((k) => k.toLowerCase().trim()),
        });

        await Activity.create({
            type: 'create',
            message: `Sous-catégorie "${name}" créée`,
            userId: req.user._id,
        });

        res.status(201).json(subcategory);
    } catch (err) {
        next(err);
    }
});

// PUT /api/subcategories/:id
router.put('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const update = { ...req.body };
        if (update.keywords) {
            update.keywords = update.keywords.map((k) => k.toLowerCase().trim());
        }
        const subcategory = await SubCategory.findByIdAndUpdate(
            req.params.id,
            { $set: update },
            { new: true, runValidators: true }
        );
        if (!subcategory) return res.status(404).json({ error: 'Sous-catégorie non trouvée' });
        res.json(subcategory);
    } catch (err) {
        next(err);
    }
});

// DELETE /api/subcategories/:id  (cascade daily sales)
router.delete('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const subcategory = await SubCategory.findById(req.params.id);
        if (!subcategory) return res.status(404).json({ error: 'Sous-catégorie non trouvée' });

        await DailySale.deleteMany({ subCategoryId: subcategory._id });
        await SubCategory.findByIdAndDelete(subcategory._id);

        await Activity.create({
            type: 'delete',
            message: `Sous-catégorie "${subcategory.name}" supprimée`,
            userId: req.user._id,
        });

        res.json({ message: 'Sous-catégorie supprimée' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
