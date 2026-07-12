const express = require('express');
const router = express.Router();
const systemState = require('../core/systemState');
const queueManager = require('../core/queueManager');
const logger = require('../logs/logger');
const fs = require('fs');
const path = require('path');
const { exec, execSync, spawn } = require('child_process');
const os = require('os');

// -- SSE endpoint must come before middleware (EventSource can't set headers) --
router.get('/setup/install/stream', (req, res) => {
  if (req.query.token !== process.env.ADMIN_API_KEY) {
    return res.status(403).end('ممنوع');
  }
  runInstallSSE(req, res, req.query.token);
});

// Middleware to secure admin routes
router.use((req, res, next) => {
    const apiKey = req.headers['x-admin-api-key'];
    const clientIp = req.socket.remoteAddress;
    
    const allowedIps = (process.env.ALLOWED_ADMIN_IPS || '127.0.0.1,::1').split(',');

    if (apiKey !== process.env.ADMIN_API_KEY) {
        logger.warn(`Unauthorized admin access attempt from IP: ${clientIp}`);
        return res.status(403).json({ error: 'ممنوع' });
    }

    // Basic IP Check
    let isAllowed = false;
    for (let ip of allowedIps) {
        if (clientIp.includes(ip.trim())) {
            isAllowed = true;
            break;
        }
    }

    if (!isAllowed && process.env.NODE_ENV === 'production') {
        logger.warn(`Admin access attempt from disallowed IP: ${clientIp}`);
        return res.status(403).json({ error: 'عنوان IP غير مسموح' });
    }

    next();
});

// Admin Route: Get System Mode
router.get('/mode', (req, res) => {
    res.json({ mode: systemState.getMode() });
});

// Admin Route: Set System Mode
router.post('/mode', (req, res) => {
    const { mode } = req.body;
    if (['FULL', 'SILENT', 'CRITICAL'].includes(mode)) {
        systemState.setMode(mode);
        logger.info(`Admin changed system mode to ${mode}`);
        res.json({ message: `تم تحديث الوضع إلى ${mode}`, mode: systemState.getMode() });
    } else {
        res.status(400).json({ error: 'وضع غير صالح' });
    }
});

// Admin Route: View Queue
router.get('/queue', (req, res) => {
    res.json({ size: queueManager.getQueueSize(), items: queueManager.getQueue() });
});

// Admin Route: Manual Queue Process Trigger
router.post('/queue/process', async (req, res) => {
    logger.info('Admin triggered manual queue processing.');
    // Simulated processing
    await queueManager.processQueue(async (item) => {
        logger.info(`Processing queued item: ${item.operation}`);
        // In reality, this would replay the operation on the DB
    });
    res.json({ message: 'تم تفعيل معالجة قائمة الانتظار', remaining: queueManager.getQueueSize() });
});

// Admin Route: View Logs
router.get('/logs', (req, res) => {
    const logPath = path.join(__dirname, '../logs/combined.log');
    if (fs.existsSync(logPath)) {
        // Just return last N lines in a real app, returning full file here for simplicity
        const logs = fs.readFileSync(logPath, 'utf8').split('\n').filter(Boolean).map(JSON.parse).slice(-100);
        res.json(logs);
    } else {
        res.json([]);
    }
});

// ─── Server Setup Routes ───────────────────────────────────────────────

const ROOT_DIR = path.resolve(__dirname, '../../..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'Engineering-System-Frontend-main');
const BACKEND_DIR = path.join(ROOT_DIR, 'company-system/backend');
const LICENSE_PATH = path.join(BACKEND_DIR, 'license.json');

function readEnv(envPath) {
  try {
    const content = fs.readFileSync(envPath, 'utf8');
    const env = {};
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...vals] = trimmed.split('=');
        env[key.trim()] = vals.join('=').trim();
      }
    });
    return env;
  } catch { return {}; }
}

function writeEnv(envPath, env) {
  const content = Object.entries(env)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n';
  fs.writeFileSync(envPath, content, 'utf8');
}

function parseFrontendPort(frontendEnv) {
  try {
    if (frontendEnv.VITE_API_BASE_URL) {
      return new URL(frontendEnv.VITE_API_BASE_URL).port || '5173';
    }
  } catch {}
  return '5173';
}

router.get('/setup/status', (req, res) => {
  const backendEnv = readEnv(path.join(BACKEND_DIR, '.env'));
  const frontendEnv = readEnv(path.join(FRONTEND_DIR, '.env'));

  let licenseStatus = { valid: false, reason: 'لم يتم التحقق' };
  try {
    const { validateLicense } = require('../../shared/license');
    licenseStatus = validateLicense();
  } catch (e) {
    licenseStatus = { valid: false, reason: "خطأ في التحقق من الترخيص: " + e.message };
  }

  const interfaces = os.networkInterfaces();
  const networkIps = [];
  Object.keys(interfaces).forEach(name => {
    interfaces[name].forEach(details => {
      if (details.family === 'IPv4' && !details.internal) {
        networkIps.push({ name, address: details.address, mac: details.mac });
      }
    });
  });

  res.json({
    ports: {
      backend: backendEnv.PORT || '5000',
      frontend: parseFrontendPort(frontendEnv),
    },
    license: licenseStatus,
    network: networkIps,
    directories: {
      backend: fs.existsSync(BACKEND_DIR),
      frontend: fs.existsSync(FRONTEND_DIR),
    }
  });
});

router.post('/setup/port', (req, res) => {
  const { backendPort, frontendPort } = req.body;

  if (backendPort) {
    const backendEnv = readEnv(path.join(BACKEND_DIR, '.env'));
    backendEnv.PORT = String(backendPort);
    writeEnv(path.join(BACKEND_DIR, '.env'), backendEnv);
  }

  if (frontendPort) {
    const frontendEnv = readEnv(path.join(FRONTEND_DIR, '.env'));
    try {
      if (frontendEnv.VITE_API_BASE_URL) {
        const url = new URL(frontendEnv.VITE_API_BASE_URL);
        url.port = String(frontendPort);
        frontendEnv.VITE_API_BASE_URL = url.toString().replace(/\/+$/, '');
      }
    } catch (e) {
      logger.warn(`Failed to update frontend port: ${e.message}`);
    }
    writeEnv(path.join(FRONTEND_DIR, '.env'), frontendEnv);
  }

  logger.info(`Ports updated: backend=${backendPort} frontend=${frontendPort}`);
  res.json({ message: 'تم تحديث المنافذ' });
});

router.post('/setup/license', (req, res) => {
  const { licenseKey } = req.body;
  if (!licenseKey) {
    return res.status(400).json({ error: 'مفتاح الترخيص مطلوب' });
  }

  try {
    fs.writeFileSync(LICENSE_PATH, licenseKey, 'utf8');
    const { validateLicense } = require('../../shared/license');
    const result = validateLicense();
    logger.info(`License updated: valid=${result.valid}`);
    res.json(result);
  } catch (e) {
    res.status(500).json({ valid: false, reason: "خطأ في الخادم: " + e.message });
  }
});

// Shared install logic
function runInstallSSE(req, res, apiKey) {
  if (apiKey !== process.env.ADMIN_API_KEY) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  const dirs = [
    { name: 'Backend', dir: BACKEND_DIR },
    { name: 'Frontend', dir: FRONTEND_DIR },
  ];

  let idx = 0;
  function runNext() {
    if (idx >= dirs.length) {
      res.write(`data: ${JSON.stringify({ type: 'done', message: 'اكتمل التثبيت' })}\n\n`);
      return res.end();
    }
    const { name, dir } = dirs[idx];
    res.write(`data: ${JSON.stringify({ type: 'log', message: `جاري تثبيت تبعيات ${name}...` })}\n\n`);

    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const proc = spawn(npmCmd, ['install'], { cwd: dir, shell: true });
    proc.stdout.on('data', (data) => {
      const lines = data.toString().split('\n').filter(Boolean);
      lines.forEach(line => res.write(`data: ${JSON.stringify({ type: 'log', message: line.trim() })}\n\n`));
    });
    proc.stderr.on('data', (data) => {
      const lines = data.toString().split('\n').filter(Boolean);
      lines.forEach(line => res.write(`data: ${JSON.stringify({ type: 'log', message: line.trim() })}\n\n`));
    });
    proc.on('close', (code) => {
      res.write(`data: ${JSON.stringify({ type: code === 0 ? 'success' : 'error', message: `${name} ${code === 0 ? 'تم التثبيت' : 'فشل التثبيت'}` })}\n\n`);
      idx++;
      runNext();
    });
  }
  return runNext();
}

// POST endpoint for fetch-based calls
router.post('/setup/install', (req, res) => {
  runInstallSSE(req, res, req.headers['x-admin-api-key']);
});

router.post('/setup/network', async (req, res) => {
  const { ips, broadcast } = req.body;
  if (!ips || !Array.isArray(ips) || ips.length === 0) {
    return res.status(400).json({ error: 'مطلوب عنوان IP واحد على الأقل' });
  }

  try {
    const frontendEnv = readEnv(path.join(FRONTEND_DIR, '.env'));
    const backendEnv = readEnv(path.join(BACKEND_DIR, '.env'));
    const backendPort = backendEnv.PORT || '5000';
    const frontendPort = parseFrontendPort(frontendEnv);

    const primaryIp = ips[0];
    const backendUrl = `http://${primaryIp}:${backendPort}`;

    frontendEnv.VITE_API_BASE_URL = `${backendUrl}/api`;
    frontendEnv.VITE_API_URL = backendUrl;
    frontendEnv.VITE_PROXY_TARGET = backendUrl;
    writeEnv(path.join(FRONTEND_DIR, '.env'), frontendEnv);

    const frontendUrls = ips.map(ip => `http://${ip}:${frontendPort}`);
    backendEnv.FRONTEND_ORIGINS = JSON.stringify(frontendUrls);
    writeEnv(path.join(BACKEND_DIR, '.env'), backendEnv);

    logger.info(`Network configured for IPs: ${ips.join(', ')}`);
    res.json({ message: 'تم تحديث تكوين الشبكة', ips, frontendUrls });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/setup/start', (req, res) => {
  try {
    const cmd = `start cmd /c "cd /d "${ROOT_DIR}" && pm2 start deploy\\pm2.config.js"`;
    exec(cmd, (error) => {
      if (error) {
        logger.error(`Failed to start services: ${error.message}`);
        return res.status(500).json({ error: "خطأ في بدء الخدمات: " + error.message });
      }
      res.json({ message: 'جاري بدء الخدمات...' });
    });
      } catch (e) {
    res.status(500).json({ error: "خطأ في الخادم: " + e.message });
  }
});

router.post('/setup/stop', (req, res) => {
  try {
    exec('pm2 stop all', (error) => {
      if (error) {
        logger.error(`Failed to stop services: ${error.message}`);
        return res.status(500).json({ error: "خطأ في إيقاف الخدمات: " + error.message });
      }
      res.json({ message: 'تم إيقاف الخدمات' });
    });
    } catch (e) {
    res.status(500).json({ error: "خطأ في الخادم: " + e.message });
  }
});

module.exports = router;
