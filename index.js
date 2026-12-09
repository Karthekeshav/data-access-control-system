require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');

const User = require('./models/User');
const DatasetAccess = require('./models/DatasetAccess');

const authRoutes = require('./routes/auth');
const datasetRoutes = require('./routes/datasets');
const accessRoutes = require('./routes/access');

const app = express();

// Read JSON request bodies
app.use(express.json());

// Application routes
app.use('/api/auth', authRoutes);
app.use('/api/datasets', datasetRoutes);
app.use('/api/access', accessRoutes);

// API root
app.get('/', (req, res) => {
    res.json({
        message: 'Data Access Control API is running'
    });
});

// Check backend and database connection
app.get('/api/health', (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        status: connected ? 'ok' : 'unavailable',
        database: connected ? 'connected' : 'disconnected'
    });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB before accepting requests
async function startServer() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is missing from .env');
        }

        await mongoose.connect(process.env.MONGODB_URI);

        // Wait for unique email and access-assignment indexes
        await User.init();
        await DatasetAccess.init();

        console.log('MongoDB Atlas connected');

        app.listen(PORT, () => {
            console.log(`API running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Startup failed:', error.message);
        process.exit(1);
    }
}

startServer();