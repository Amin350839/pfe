const router = require('express').Router();
const User = require('../models/User');
const Activity = require('../models/Activity');
const { verifyToken, requireRole } = require('../middleware/auth');

// All user routes require authentication + admin role
router.use(verifyToken);

// GET /api/users
router.get('/', requireRole('admin'), async (req, res, next) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        next(err);
    }
});

// POST /api/users
router.post('/', requireRole('admin'), async (req, res, next) => {
    try {
        const { username, email, password, role } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Tous les champs sont requis' });
        }

        const existing = await User.findOne({
            $or: [
                { username: username.trim().toLowerCase() },
                { email: email.trim().toLowerCase() },
            ],
        });
        if (existing) {
            return res.status(409).json({ error: "Nom d'utilisateur ou email déjà utilisé" });
        }

        const user = await User.create({
            username: username.trim().toLowerCase(),
            email: email.trim().toLowerCase(),
            passwordHash: password,
            role: role || 'viewer',
        });

        await Activity.create({
            type: 'create',
            message: `Utilisateur "${user.username}" créé`,
            userId: req.user._id,
        });

        res.status(201).json(user);
    } catch (err) {
        next(err);
    }
});

// PUT /api/users/:id
router.put('/:id', verifyToken, async (req, res, next) => {
    try {
        // Allow if admin or self
        if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
            return res.status(403).json({ error: 'Non autorisé' });
        }
        const { username, email, role, password } = req.body;
        const update = {};

        if (username) update.username = username.trim().toLowerCase();
        if (email) update.email = email.trim().toLowerCase();
        if (role && req.user.role === 'admin') update.role = role;
        if (req.body.settings) update.settings = req.body.settings;

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

        Object.assign(user, update);
        if (password) user.passwordHash = password; // Will be hashed by pre-save hook
        await user.save();

        res.json(user);
    } catch (err) {
        next(err);
    }
});

// DELETE /api/users/:id
router.delete('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

        await Activity.create({
            type: 'delete',
            message: `Utilisateur "${user.username}" supprimé`,
            userId: req.user._id,
        });

        res.json({ message: 'Utilisateur supprimé' });
    } catch (err) {
        next(err);
    }
});

// PATCH /api/users/:id/toggle-active
router.patch('/:id/toggle-active', requireRole('admin'), async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

        user.isActive = !user.isActive;
        await user.save();

        await Activity.create({
            type: 'update',
            message: `Utilisateur "${user.username}" ${user.isActive ? 'activé' : 'désactivé'}`,
            userId: req.user._id,
        });

        res.json(user);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
