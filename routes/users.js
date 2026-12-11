const express = require('express');

const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/', async (req, res) => {
    try {
        const users = await User.find({ role: 'USER' })
            .select('_id name email role')
            .sort({ name: 1 })
            .lean();

        return res.status(200).json({ users });
    } catch (error) {
        console.error('User listing failed:', error.name);

        return res.status(500).json({
            message: 'Could not load users'
        });
    }
});

module.exports = router;