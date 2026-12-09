const express = require('express');
const Dataset = require('../models/Dataset');
const requireAuth = require('../middleware/requireAuth');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

// Every dataset request must be authenticated
router.use(requireAuth);

// Only administrators can create datasets
router.post('/', requireAdmin, async (req, res) => {
    const { title, description } = req.body || {};

    if (
        typeof title !== 'string' ||
        !title.trim() ||
        (
            description !== undefined &&
            typeof description !== 'string'
        )
    ) {
        return res.status(400).json({
            message: 'Enter a title and an optional text description'
        });
    }

    try {
        const dataset = await Dataset.create({
            title: title.trim(),
            description: description === undefined
                ? ''
                : description.trim(),
            createdBy: req.user._id
        });

        return res.status(201).json({
            message: 'Dataset created',
            dataset
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Title must be at most 120 characters and description at most 5000 characters'
            });
        }

        console.error('Dataset creation failed:', error.name);

        return res.status(500).json({
            message: 'Could not create dataset'
        });
    }
});

module.exports = router;