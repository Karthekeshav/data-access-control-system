const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();


router.post('/register', async (req, res) => {
    const { name, email, password } = req.body || {};

    if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string'
    ) {
        return res.status(400).json({
            message: 'Name, email and password are required'
        });
    }

    if (
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(400).json({
            message: 'Password must be at least 8 characters and at most 72 bytes'
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            passwordHash,
            role: 'USER'
        });

        return res.status(201).json({
            message: 'Account created',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'An account with this email already exists'
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Enter a valid name and email address'
            });
        }

        console.error('Registration failed:', error.name);

        return res.status(500).json({
            message: 'Could not create account'
        });
    }
});

module.exports = router;