require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');

const logger = require('./logs/logger');
const socketManager = require('./core/socketManager');
const { validateLicense, generateLocalLicense } = require('../shared/license');
const systemState = require('./core/systemState');
const { setupBackupCron } = require('./workers/backupWorker');

const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// Boot Validation Phase
logger.info('System booting up...');

// Only for setup: generate a license if one doesn't exist. In prod, remove this.
const fs = require('fs');
const path = require('path');
if (!fs.existsSync(path.join(__dirname, 'license.json'))) {
    generateLocalLicense();
}

const licenseCheck = validateLicense();
if (!licenseCheck.valid) {
    logger.error(`Boot Failed: ${licenseCheck.reason}`);
    process.exit(1); // Stop execution
} else {
    logger.info(`License Valid. Max allowed instances: ${licenseCheck.maxLicenses}`);
    systemState.licenseValid = true;
}

// Database Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/company-system', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    logger.info('Connected to MongoDB');
    if(systemState.getMode() !== 'FULL') systemState.setMode('FULL');
}).catch(err => {
    logger.error('MongoDB connection error. Starting in SILENT mode.', err);
    systemState.setMode('SILENT'); // Auto-fallback
});

// Listen to DB disconnects
mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected. Switching to SILENT mode.');
    systemState.setMode('SILENT');
});
mongoose.connection.on('reconnected', () => {
    logger.info('MongoDB reconnected. Switching to FULL mode.');
    systemState.setMode('FULL');
});

// Init Sockets
socketManager.init(server);

// Routes
app.use('/api', userRoutes);
app.use('/api/admin', adminRoutes);

// Cron Jobs
setupBackupCron();

// Queue Processor Auto-healing (every 60s)
const queueManager = require('./core/queueManager');
setInterval(async () => {
    if (systemState.getMode() === 'FULL' && queueManager.getQueueSize() > 0) {
        logger.info('Auto-healing: Attempting to process queue...');
        // In a real app we'd try to insert records into DB here
        await queueManager.processQueue(async (item) => {
            if (item.operation === 'INSERT_RECORD') {
                const Record = require('./models/Record');
                const newRecord = new Record({ data: item.data.data });
                await newRecord.save();
                logger.info(`Auto-healed record: ${newRecord._id}`);
            }
        });
    }
}, 60000);

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
});
