const router = require('express').Router();
const Category = require('../models/Category');
const SubCategory = require('../models/SubCategory');
const Objective = require('../models/Objective');
const DailySale = require('../models/DailySale');
const Activity = require('../models/Activity');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/categories
router.get('/', async (req, res, next) => {
    try {
        let categories;
        
        // Si on demande uniquement les actives
        if (req.query.active === 'true') {
            categories = await Category.find({ isActive: true }).sort({ displayOrder: 1 });
        } else {
            // Sinon, retourner toutes les catégories (actives ET inactives)
            categories = await Category.find().sort({ displayOrder: 1 });
        }
        
        res.json(categories);
    } catch (err) {
        next(err);
    }
});

// GET /api/categories/:id
router.get('/:id', async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ error: 'Catégorie non trouvée' });
        }
        res.json(category);
    } catch (err) {
        next(err);
    }
});

// POST /api/categories
router.post('/', requireRole('admin'), async (req, res, next) => {
    try {
        const { name, description, color, icon } = req.body;
        if (!name) return res.status(400).json({ error: 'Le nom est requis' });

        const maxOrder = await Category.findOne().sort({ displayOrder: -1 });
        const displayOrder = (maxOrder?.displayOrder || 0) + 1;

        const category = await Category.create({
            name,
            description,
            color,
            icon,
            displayOrder,
            isActive: true
        });

        await Activity.create({
            type: 'create',
            message: `Catégorie "${name}" créée`,
            userId: req.user._id
        });

        res.status(201).json(category);
    } catch (err) {
        next(err);
    }
});

// PUT /api/categories/:id
router.put('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!category) return res.status(404).json({ error: 'Catégorie non trouvée' });
        
        await Activity.create({
            type: 'update',
            message: `Catégorie "${category.name}" mise à jour`,
            userId: req.user._id
        });
        
        res.json(category);
    } catch (err) {
        next(err);
    }
});

// DELETE /api/categories/:id (cascade delete subcategories, objectives, sales)
router.delete('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) return res.status(404).json({ error: 'Catégorie non trouvée' });

        // Get subcategory IDs for cascading daily sales delete
        const subCats = await SubCategory.find({ categoryId: category._id });
        const subIds = subCats.map((sc) => sc._id);

        await DailySale.deleteMany({ subCategoryId: { $in: subIds } });
        await SubCategory.deleteMany({ categoryId: category._id });
        await Objective.deleteMany({ categoryId: category._id });
        await Category.findByIdAndDelete(category._id);

        await Activity.create({
            type: 'delete',
            message: `Catégorie "${category.name}" supprimée (avec sous-catégories, objectifs, ventes)`,
            userId: req.user._id
        });

        res.json({ message: 'Catégorie supprimée' });
    } catch (err) {
        next(err);
    }
});

// PATCH /api/categories/:id/toggle-active
router.patch('/:id/toggle-active', requireRole('admin'), async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) return res.status(404).json({ error: 'Catégorie non trouvée' });

        category.isActive = !category.isActive;
        await category.save();
        
        await Activity.create({
            type: 'update',
            message: `Catégorie "${category.name}" ${category.isActive ? 'activée' : 'désactivée'}`,
            userId: req.user._id
        });
        
        res.json(category);
    } catch (err) {
        next(err);
    }
});

module.exports = router;