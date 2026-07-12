const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const logger = require('../logs/logger');
const queueManager = require('../core/queueManager');
const systemState = require('../core/systemState');

function setupBackupCron() {
    // Run every 6 hours: 0 */6 * * *
    // For demo purposes running every 2 minutes: */2 * * * *
    cron.schedule('0 */6 * * *', () => {
        logger.info('Starting scheduled system backup...');
        try {
            const backupDir = path.join(__dirname, '../backup');
            if (!fs.existsSync(backupDir)) {
                fs.mkdirSync(backupDir);
            }

            const timestamp = Date.now();
            const backupData = {
                timestamp,
                mode: systemState.getMode(),
                queue: queueManager.getQueue(),
                uptime: systemState.getMetrics().uptime
            };

            const backupPath = path.join(backupDir, `backup-${timestamp}.json`);
            fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
            
            logger.info(`Backup successful: ${backupPath}`);
        } catch (error) {
            logger.error(`Backup failed: ${error.message}`);
        }
    });

    logger.info('Backup cron job scheduled (every 6 hours).');
}

module.exports = { setupBackupCron };
