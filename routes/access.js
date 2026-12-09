const express = require('express');

const User = require('../models/User');
const Dataset = require('../models/Dataset');
const DatasetAccess = require('../models/DatasetAccess');

const requireAuth = require('../middleware/requireAuth');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

// Every access-management request requires an admin
router.use(requireAuth, requireAdmin);

function validId(value) {
    return (
        typeof value === 'string' &&
        /^[a-f0-9]{24}$/i.test(value)
    );
}

// Assign a dataset to a user
router.post('/', async (req, res) => {
    const { userId, datasetId } = req.body || {};

    if (!validId(userId) || !validId(datasetId)) {
        return res.status(400).json({
            message: 'Provide valid userId and datasetId values'
        });
    }

    try {
        const [user, dataset] = await Promise.all([
            User.findById(userId),
            Dataset.findById(datasetId)
        ]);

        if (!user || !dataset) {
            return res.status(404).json({
                message: 'User or dataset not found'
            });
        }

        if (user.role !== 'USER') {
            return res.status(400).json({
                message: 'Assign datasets to a USER account'
            });
        }

        const assignment = await DatasetAccess.create({
            userId: user._id,
            datasetId: dataset._id,
            grantedBy: req.user._id
        });

        return res.status(201).json({
            message: 'Dataset access granted',
            assignment
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'This user already has access to this dataset'
            });
        }

        console.error('Access assignment failed:', error.name);

        return res.status(500).json({
            message: 'Could not assign dataset access'
        });
    }
});

// Admin can view all assignments
router.get('/', async (req, res) => {
    try {
        const assignments = await DatasetAccess.find()
            .sort({ grantedAt: -1 })
            .populate('userId', 'name email role')
            .populate('datasetId', 'title')
            .populate('grantedBy', 'name email');

        return res.status(200).json({ assignments });
    } catch (error) {
        console.error('Assignment lookup failed:', error.name);

        return res.status(500).json({
            message: 'Could not load access assignments'
        });
    }
});
// Revoke a user's access to a dataset
router.delete('/:datasetId/:userId', async (req, res) => {
    const { datasetId, userId } = req.params;

    if (!validId(datasetId) || !validId(userId)) {
        return res.status(400).json({
            message: 'Provide valid dataset and user IDs'
        });
    }

    try {
        const assignment = await DatasetAccess.findOneAndDelete({
            datasetId,
            userId
        });

        if (!assignment) {
            return res.status(404).json({
                message: 'Access assignment not found'
            });
        }

        return res.status(200).json({
            message: 'Dataset access revoked'
        });
    } catch (error) {
        console.error('Access revocation failed:', error.name);

        return res.status(500).json({
            message: 'Could not revoke dataset access'
        });
    }
});
module.exports = router;