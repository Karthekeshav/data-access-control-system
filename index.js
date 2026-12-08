require('dotenv').config();

const express = require('express');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        message: 'Data Access Control API is running'
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok'
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`API running at http://localhost:${PORT}`);
});