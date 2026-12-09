const express = require('express');

const Dataset = require('../models/Dataset');
const DatasetAccess = require('../models/DatasetAccess');

const requireAuth = require('../middleware/requireAuth');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

router.use(requireAuth);

// CREATE: admins only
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

// LIST: admins see all; users see assigned datasets only
router.get('/', async (req, res) => {
    try {
        let filter = {};

        if (req.user.role !== 'ADMIN') {
            const assignedIds = await DatasetAccess.distinct(
                'datasetId',
                { userId: req.user._id }
            );

            filter = {
                _id: { $in: assignedIds }
            };
        }

        const datasets = await Dataset.find(filter)
            .sort({ createdAt: -1 });

        return res.status(200).json({ datasets });
    } catch (error) {
        console.error('Dataset listing failed:', error.name);

        return res.status(500).json({
            message: 'Could not load datasets'
        });
    }
});

// DETAILS: verify permission before returning the dataset
router.get('/:id', async (req, res) => {
    const datasetId = req.params.id;

    if (!/^[a-f0-9]{24}$/i.test(datasetId)) {
        return res.status(400).json({
            message: 'Invalid dataset ID'
        });
    }

    try {
        if (req.user.role !== 'ADMIN') {
            const assignment = await DatasetAccess.exists({
                userId: req.user._id,
                datasetId
            });

            if (!assignment) {
                return res.status(403).json({
                    message: 'You do not have access to this dataset'
                });
            }
        }

        const dataset = await Dataset.findById(datasetId);

        if (!dataset) {
            return res.status(404).json({
                message: 'Dataset not found'
            });
        }

        return res.status(200).json({ dataset });
    } catch (error) {
        console.error('Dataset lookup failed:', error.name);

        return res.status(500).json({
            message: 'Could not load dataset'
        });
    }
});

module.exports = router;