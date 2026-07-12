const os = require('os');

class SystemState {
    constructor() {
        // Modes: FULL, SILENT, CRITICAL
        this.mode = 'FULL';
        this.uptime = Date.now();
        this.licenseValid = false;
        this.activeRequests = 0;
    }

    setMode(newMode) {
        if (['FULL', 'SILENT', 'CRITICAL'].includes(newMode)) {
            this.mode = newMode;
        }
    }

    getMode() {
        return this.mode;
    }

    incrementRequest() {
        this.activeRequests++;
    }

    decrementRequest() {
        this.activeRequests--;
    }

    getMetrics(queueSize) {
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        
        return {
            mode: this.mode,
            cpu: os.loadavg()[0], // 1 minute load average
            ramUsagePercentage: ((usedMem / totalMem) * 100).toFixed(2),
            queueSize: queueSize,
            activeRequests: this.activeRequests,
            uptime: Math.floor((Date.now() - this.uptime) / 1000), // seconds
            licenseValid: this.licenseValid
        };
    }
}

module.exports = new SystemState();
