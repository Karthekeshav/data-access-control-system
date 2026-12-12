require('dotenv').config();

const path = require('node:path');
const express = require('express');
const mongoose = require('mongoose');

const User = require('./models/User');
const DatasetAccess = require('./models/DatasetAccess');
const authRoutes = require('./routes/auth');
const datasetRoutes = require('./routes/datasets');
const accessRoutes = require('./routes/access');
const userRoutes = require('./routes/users');

const app = express();

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/datasets', datasetRoutes);
app.use('/api/access', accessRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        status: connected ? 'ok' : 'unavailable',
        database: connected ? 'connected' : 'disconnected'
    });
});

app.use(express.static(path.join(__dirname, 'frontend', 'dist')));

app.get('/', (req, res) => {
    res.json({ message: 'Data Access Control API is running' });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is missing');
        }

        await mongoose.connect(process.env.MONGODB_URI);
        await User.init();
        await DatasetAccess.init();

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`API listening on port ${PORT}`);
        });
    } catch (error) {
        console.error('Startup failed:', error.message);
        process.exit(1);
    }
}

startServer();
