const router = require('express').Router();
const Activity = require('../models/Activity');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/activities?limit=10
router.get('/', async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const activities = await Activity.find()
            .sort({ createdAt: -1 })
            .limit(limit);
        res.json(activities);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
