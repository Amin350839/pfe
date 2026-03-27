const router = require('express').Router();
const Objective = require('../models/Objective');
const Category = require('../models/Category');
const Activity = require('../models/Activity');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/objectives
router.get('/', async (req, res, next) => {
    try {
        const filter = {};
        if (req.query.year) filter.year = Number(req.query.year);
        if (req.query.month) filter.month = Number(req.query.month);
        if (req.query.type) filter.objectiveType = req.query.type;
        if (req.query.categoryId) filter.categoryId = req.query.categoryId;

        let objectives = await Objective.find(filter).sort({ year: -1, month: -1 });
        
        // Optionnel : filtrer les objectifs des catégories inactives
        if (req.query.activeOnly === 'true') {
            const activeCategories = await Category.find({ isActive: true });
            const activeCategoryIds = activeCategories.map(c => c._id.toString());
            objectives = objectives.filter(obj => 
                activeCategoryIds.includes(obj.categoryId.toString())
            );
        }
        
        res.json(objectives);
    } catch (err) {
        next(err);
    }
});

// GET /api/objectives/:id
router.get('/:id', async (req, res, next) => {
    try {
        const objective = await Objective.findById(req.params.id);
        if (!objective) {
            return res.status(404).json({ error: 'Objectif non trouvé' });
        }
        res.json(objective);
    } catch (err) {
        next(err);
    }
});

// POST /api/objectives (upsert — replaces existing for same key)
router.post('/', requireRole('admin', 'manager'), async (req, res, next) => {
    try {
        const { categoryId, objectiveType, year, month, targetValue } = req.body;

        if (!categoryId || !objectiveType || !year || targetValue === undefined) {
            return res.status(400).json({ error: 'Champs requis manquants' });
        }

        // Vérifier que la catégorie existe
        const category = await Category.findById(categoryId);
        if (!category) {
            return res.status(404).json({ error: 'Catégorie non trouvée' });
        }

        // Upsert: find existing and replace, or create new
        const filter = { categoryId, objectiveType, year, month: month ?? null };
        const objective = await Objective.findOneAndUpdate(
            filter,
            {
                $set: {
                    targetValue,
                    createdBy: req.user._id
                },
                $setOnInsert: {
                    categoryId,
                    objectiveType,
                    year,
                    month: month ?? null
                }
            },
            { upsert: true, new: true, runValidators: true }
        );

        await Activity.create({
            type: 'update',
            message: `Objectif ${objectiveType} ${year}${month ? '/' + month : ''} défini: ${targetValue} unités pour ${category.name}`,
            userId: req.user._id
        });

        res.status(201).json(objective);
    } catch (err) {
        next(err);
    }
});

// PUT /api/objectives/:id
router.put('/:id', requireRole('admin', 'manager'), async (req, res, next) => {
    try {
        const objective = await Objective.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!objective) return res.status(404).json({ error: 'Objectif non trouvé' });
        
        const category = await Category.findById(objective.categoryId);
        await Activity.create({
            type: 'update',
            message: `Objectif ${objective.objectiveType} ${objective.year}${objective.month ? '/' + objective.month : ''} modifié: ${objective.targetValue} unités`,
            userId: req.user._id
        });
        
        res.json(objective);
    } catch (err) {
        next(err);
    }
});

// DELETE /api/objectives/:id
router.delete('/:id', requireRole('admin', 'manager'), async (req, res, next) => {
    try {
        const objective = await Objective.findByIdAndDelete(req.params.id);
        if (!objective) return res.status(404).json({ error: 'Objectif non trouvé' });
        
        await Activity.create({
            type: 'delete',
            message: `Objectif supprimé`,
            userId: req.user._id
        });
        
        res.json({ message: 'Objectif supprimé' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;