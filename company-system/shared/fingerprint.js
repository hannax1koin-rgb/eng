const os = require('os');
const crypto = require('crypto');

/**
 * Generates a hardware fingerprint based on CPU info, OS platform, and MAC addresses.
 * @returns {string} SHA-256 hash representing the hardware fingerprint.
 */
function generateFingerprint() {
    const cpus = os.cpus();
    const cpuModel = cpus.length > 0 ? cpus[0].model : 'UnknownCPU';
    const cpuSpeed = cpus.length > 0 ? cpus[0].speed : 'UnknownSpeed';
    const platform = os.platform();
    
    // Get MAC addresses
    const interfaces = os.networkInterfaces();
    let macAddresses = [];
    for (let iface in interfaces) {
        interfaces[iface].forEach((details) => {
            if (!details.internal && details.mac && details.mac !== '00:00:00:00:00:00') {
                macAddresses.push(details.mac);
            }
        });
    }
    // Sort to ensure consistency
    macAddresses.sort();

    const rawData = `${cpuModel}-${cpuSpeed}-${platform}-${macAddresses.join('|')}`;
    
    return crypto.createHash('sha256').update(rawData).digest('hex');
}

module.exports = {
    generateFingerprint
};
