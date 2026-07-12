const express = require('express');
const router = express.Router();
const systemState = require('../core/systemState');
const queueManager = require('../core/queueManager');
const logger = require('../logs/logger');
const Record = require('../models/Record');

// Middleware to track active requests and check modes
router.use((req, res, next) => {
    systemState.incrementRequest();
    
    res.on('finish', () => {
        systemState.decrementRequest();
    });

    if (systemState.getMode() === 'CRITICAL' && req.method !== 'GET') {
        // Enqueue silently, return 202 Accepted
        queueManager.add(req.method + ' ' + req.originalUrl, req.body);
        logger.warn(`CRITICAL MODE: Request queued silently ${req.originalUrl}`);
        return res.status(202).json({ message: 'تم قبول الطلب ووضعه في قائمة الانتظار بسبب حالة النظام الحرجة.' });
    }

    if (systemState.getMode() === 'SILENT' && req.method !== 'GET') {
        // Try to process normally, but intercept errors
        const originalSend = res.send;
        let responseSent = false;
        
        // This is a simplified approach. Ideally we'd wrap async handlers to catch DB errors.
        next();
        return;
    }

    next();
});

// A route that simulates writing data
router.post('/record', async (req, res) => {
    try {
        if (systemState.getMode() === 'CRITICAL' || systemState.getMode() === 'SILENT') {
            // Force queueing in Silent mode if we assume DB might be down
            queueManager.add('INSERT_RECORD', req.body);
            return res.status(202).json({ message: 'تم وضع السجل في قائمة الانتظار.', silentMode: systemState.getMode() === 'SILENT' });
        }

        const newRecord = new Record({ data: req.body.data || 'Dummy data' });
        await newRecord.save();
        res.status(201).json({ message: 'تم إنشاء السجل', record: newRecord });
    } catch (err) {
        logger.error('Failed to save record:', err);
        
        if (systemState.getMode() === 'FULL') {
            // Auto switch to silent mode on DB error
            systemState.setMode('SILENT');
            logger.warn('System auto-switched to SILENT mode due to DB error.');
            
            queueManager.add('INSERT_RECORD', req.body);
            return res.status(202).json({ message: 'تم وضع السجل في قائمة الانتظار (النظام متدهور).', silentMode: true });
        }
        
        res.status(500).json({ error: 'خطأ داخلي في الخادم' });
    }
});

// Read route
router.get('/records', async (req, res) => {
    try {
        const records = await Record.find().limit(50);
        res.json(records);
    } catch (err) {
        logger.error('Failed to fetch records:', err);
        res.status(500).json({ error: 'قاعدة البيانات غير متاحة' });
    }
});

module.exports = router;
