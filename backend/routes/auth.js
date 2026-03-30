const router = require('express').Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Activity = require('../models/Activity');
const { verifyToken } = require('../middleware/auth');
const { sendVerificationEmail } = require('../emailService');

// Derive frontend base URL from environment or default to localhost
const APP_URL = process.env.APP_URL || 'http://localhost:5173';

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
    try {
        const { username, password } = req.body;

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

        // Block login if email not verified yet
        if (!user.isVerified) {
            return res.status(403).json({
                error: "Votre email n'est pas encore vérifié. Vérifiez votre boîte mail.",
                code: 'EMAIL_NOT_VERIFIED',
                email: user.email,
            });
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

        // Generate a secure verification token
        const rawToken = crypto.randomBytes(32).toString('hex');

        const user = await User.create({
            username: username.trim(),
            email: email.trim().toLowerCase(),
            passwordHash: password,
            role: 'viewer',
            isActive: false,       // Inactive until email is verified
            isVerified: false,
            verificationToken: rawToken,
            verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
        });

        // Send verification email (fire-and-forget with error catch)
        try {
            await sendVerificationEmail(user.email, rawToken, APP_URL);
        } catch (emailErr) {
            console.error('Email sending failed:', emailErr.message);
            // Still continue — user was created, we just log the email failure
        }

        await Activity.create({
            type: 'create',
            message: `Nouvel utilisateur inscrit (en attente de vérification): ${user.username}`,
            userId: user._id,
        });

        res.status(201).json({
            message: "Compte créé. Vérifiez votre email pour activer votre compte.",
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/auth/verify-email?token=...
router.get('/verify-email', async (req, res, next) => {
    try {
        const { token } = req.query;

        if (!token) {
            return res.redirect(`${APP_URL}/#/verify-email?error=token_missing`);
        }

        const user = await User.findOne({ verificationToken: token });

        if (!user) {
            return res.redirect(`${APP_URL}/#/verify-email?error=invalid_token`);
        }

        if (user.verificationExpires < new Date()) {
            return res.redirect(`${APP_URL}/#/verify-email?error=token_expired&email=${encodeURIComponent(user.email)}`);
        }

        user.isVerified = true;
        user.isActive = true;
        user.verificationToken = null;
        user.verificationExpires = null;
        await user.save();

        await Activity.create({
            type: 'update',
            message: `Email vérifié: ${user.username}`,
            userId: user._id,
        });

        res.redirect(`${APP_URL}/#/verify-email?success=true`);
    } catch (err) {
        next(err);
    }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: 'Email requis' });

        const user = await User.findOne({ email: email.trim().toLowerCase() });

        if (!user) return res.status(404).json({ error: 'Aucun compte trouvé avec cet email' });
        if (user.isVerified) return res.status(400).json({ error: 'Ce compte est déjà vérifié' });

        const rawToken = crypto.randomBytes(32).toString('hex');
        user.verificationToken = rawToken;
        user.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await user.save();

        await sendVerificationEmail(user.email, rawToken, APP_URL);

        res.json({ message: 'Email de vérification renvoyé avec succès' });
    } catch (err) {
        next(err);
    }
});

// GET /api/auth/me
router.get('/me', verifyToken, (req, res) => {
    res.json({ user: req.user.toJSON() });
});

// POST /api/auth/logout
router.post('/logout', verifyToken, async (req, res) => {
    res.json({ message: 'Déconnecté avec succès' });
});

module.exports = router;
