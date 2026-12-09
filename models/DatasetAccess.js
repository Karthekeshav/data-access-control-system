const mongoose = require('mongoose');

const datasetAccessSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        datasetId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Dataset',
            required: true
        },
        grantedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        grantedAt: {
            type: Date,
            default: Date.now
        }
    },
    { collection: 'dataset_access' }
);

// Prevent assigning the same dataset to the same user twice
datasetAccessSchema.index(
    { userId: 1, datasetId: 1 },
    { unique: true }
);

datasetAccessSchema.index({ datasetId: 1 });

module.exports = mongoose.model(
    'DatasetAccess',
    datasetAccessSchema
);