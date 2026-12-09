const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error(
        'Add a JWT_SECRET of at least 32 characters to your root .env'
    );
}

// Return public account details without the password hash
function publicUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };
}

// REGISTER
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
            user: publicUser(user)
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

// LOGIN
router.post('/login', async (req, res) => {
    const { email, password } = req.body || {};

    if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !email.trim() ||
        email.length > 254 ||
        !password ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(400).json({
            message: 'Enter a valid email and password'
        });
    }

    try {
        // Explicitly request the normally hidden password hash
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select('+passwordHash');

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const token = jwt.sign({}, JWT_SECRET, {
            algorithm: 'HS256',
            subject: user.id,
            expiresIn: '1h',
            issuer: 'data-access-control-api',
            audience: 'data-access-control-client'
        });

        return res.status(200).json({
            message: 'Login successful',
            token,
            user: publicUser(user)
        });
    } catch (error) {
        console.error('Login failed:', error.name);

        return res.status(500).json({
            message: 'Could not log in'
        });
    }
});
router.get('/me', requireAuth, (req, res) => {
    res.status(200).json({
        user: publicUser(req.user)
    });
});
module.exports = router;