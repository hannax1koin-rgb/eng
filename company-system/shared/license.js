const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { generateFingerprint } = require('./fingerprint');

const LICENSE_PATH = path.join(__dirname, '../backend/license.json');
const SECRET_KEY = 'ENTERPRISE_SYSTEM_SUPER_SECRET_KEY'; // In real app, load from env or hardcode for simplicity of distribution

// Algorithm for license encryption
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

function decrypt(text) {
    let textParts = text.split(':');
    let iv = Buffer.from(textParts.shift(), 'hex');
    let encryptedText = Buffer.from(textParts.join(':'), 'hex');
    let key = crypto.createHash('sha256').update(String(SECRET_KEY)).digest('base64').substr(0, 32);
    let decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(key), iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
}

/**
 * Validates the license file.
 * Returns { valid: boolean, maxLicenses: number, reason: string }
 */
function validateLicense() {
    try {
        if (!fs.existsSync(LICENSE_PATH)) {
            return { valid: false, reason: 'License file not found.' };
        }

        const rawLicense = fs.readFileSync(LICENSE_PATH, 'utf8');
        const licenseData = JSON.parse(rawLicense);

        if (!licenseData.encryptedData) {
            return { valid: false, reason: 'Invalid license format.' };
        }

        const decryptedData = decrypt(licenseData.encryptedData);
        const parsedData = JSON.parse(decryptedData);

        const currentFingerprint = generateFingerprint();

        if (parsedData.fingerprint !== currentFingerprint) {
            return { valid: false, reason: 'License bound to different hardware.' };
        }

        if (parsedData.expiresAt && Date.now() > parsedData.expiresAt) {
            return { valid: false, reason: 'License expired.' };
        }

        return { 
            valid: true, 
            maxLicenses: parsedData.maxLicenses || 18, 
            reason: 'Valid license.' 
        };

    } catch (error) {
        console.error('License validation error:', error.message);
        return { valid: false, reason: 'License decryption/validation failed.' };
    }
}

// Helper to generate a valid license for this machine (for setup purposes)
function generateLocalLicense() {
    const fingerprint = generateFingerprint();
    const data = {
        fingerprint,
        maxLicenses: 18,
        createdAt: Date.now()
    };
    
    const text = JSON.stringify(data);
    let iv = crypto.randomBytes(IV_LENGTH);
    let key = crypto.createHash('sha256').update(String(SECRET_KEY)).digest('base64').substr(0, 32);
    let cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(key), iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    
    const finalKey = iv.toString('hex') + ':' + encrypted.toString('hex');
    
    fs.writeFileSync(LICENSE_PATH, JSON.stringify({ encryptedData: finalKey }, null, 2));
    console.log('Generated local license at', LICENSE_PATH);
}

module.exports = {
    validateLicense,
    generateLocalLicense
};
