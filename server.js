require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const { startTelemetryEngine } = require('./services/telemetrySimulator');

const app = express();
connectDB();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/transit', require('./routes/transitRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/emergency', require('./routes/emergencyRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Start Live Simulated Telemetry Engine
startTelemetryEngine();

const PORT = process.env.PORT || 3000;
let currentPort = Number(PORT);
const server = app.listen(PORT, () => {
    console.log(`Namma Bengaluru Smart Transit Server running on http://localhost:${currentPort}`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && Number.isInteger(currentPort) && currentPort > 0 && currentPort < 65535) {
        currentPort += 1;
        console.warn(`Port ${currentPort - 1} is already in use; trying port ${currentPort}.`);
        server.listen(currentPort);
        return;
    }

    console.error('Failed to start the server:', err.message);
    process.exit(1);
});