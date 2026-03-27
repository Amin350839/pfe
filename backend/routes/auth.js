const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Activity = require('../models/Activity');
const { verifyToken } = require('../middleware/auth');

// POST /api/auth/login
// POST /api/auth/login
router.post('/login', async (req, res, next) => {
    try {
        const { username, password } = req.body; // username field can contain email

        if (!username || !password) {
            return res.status(400).json({ error: "Email/Nom d'utilisateur et mot de passe requis" });
        }

        // Allow login with either username or email
        const user = await User.findOne({
            $or: [
                { username: username.trim().toLowerCase() },
                { email: username.trim().toLowerCase() }
            ]
        });

        if (!user) {
            return res.status(401).json({ error: "Identifiants incorrects" });
        }

        if (!user.isActive) {
            return res.status(403).json({ error: "Ce compte est désactivé. Contactez l'administrateur." });
        }

        const isMatch = await user.comparePassword(password.trim());
        if (!isMatch) {
            return res.status(401).json({ error: "Identifiants incorrects" });
        }

        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        // Log the login activity
        await Activity.create({
            type: 'login',
            message: `Connexion de ${user.username}`,
            userId: user._id,
        });

        res.json({ token, user: user.toJSON() });
    } catch (err) {
        next(err);
    }
});

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: "Tous les champs sont requis" });
        }

        const existingUser = await User.findOne({
            $or: [{ username: username.trim().toLowerCase() }, { email: email.trim().toLowerCase() }]
        });

        if (existingUser) {
            return res.status(400).json({ error: "Nom d'utilisateur ou email déjà utilisé" });
        }

        const user = await User.create({
            username: username.trim(),
            email: email.trim(),
            passwordHash: password, // Will be hashed by pre-save hook
            role: 'viewer', // Default role
            isActive: true
        });

        // Log activity
        await Activity.create({
            type: 'create',
            message: `Nouvel utilisateur inscrit: ${user.username}`,
            userId: user._id // Self-referenced or null? Usually system, but here we can use the new user ID
        });

        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({ token, user: user.toJSON() });
    } catch (err) {
        next(err);
    }
});

// GET /api/auth/me
router.get('/me', verifyToken, (req, res) => {
    res.json({ user: req.user.toJSON() });
});

module.exports = router;
