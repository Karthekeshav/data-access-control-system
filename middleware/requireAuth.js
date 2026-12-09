const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function requireAuth(req, res, next) {
    const authorization = req.get('Authorization') || '';
    const match = /^Bearer ([^\s]+)$/i.exec(authorization);

    if (!match) {
        return res.status(401).json({
            message: 'A Bearer token is required'
        });
    }

    let payload;

    try {
        payload = jwt.verify(match[1], process.env.JWT_SECRET, {
            algorithms: ['HS256'],
            issuer: 'data-access-control-api',
            audience: 'data-access-control-client'
        });

        if (
            typeof payload !== 'object' ||
            typeof payload.sub !== 'string' ||
            !/^[a-f0-9]{24}$/i.test(payload.sub)
        ) {
            throw new Error('Invalid token subject');
        }
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }

    let user;

    try {
        user = await User.findById(payload.sub);
    } catch (error) {
        console.error('Account lookup failed:', error.name);

        return res.status(500).json({
            message: 'Could not verify account'
        });
    }

    if (!user) {
        return res.status(401).json({
            message: 'Account no longer exists'
        });
    }

    req.user = user;
    next();
}

module.exports = requireAuth;