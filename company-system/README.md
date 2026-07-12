# Enterprise Company System

This is a complete, production-ready internal company system consisting of:
- **Backend**: Node.js, Express, Socket.io, MongoDB
- **User App**: React, Vite (Premium UI)
- **Admin Panel**: React, Vite (Secure Dashboard, Live Charts)
- **Shared**: Server-bound licensing via hardware fingerprinting

## System Features
- **Auto Recovery & Auto Start**: Fully compatible with PM2 and systemd.
- **System Modes**:
  - `FULL`: Standard operation.
  - `SILENT`: Operations continue for users, but database writes are queued internally.
  - `CRITICAL`: Write operations are blocked and queued. Read-only for users.
- **Hardware Bound License**: Ensures the system can only run on the authorized server.
- **Automated Backups**: Backups trigger every 6 hours via cron jobs.
- **Secure Admin Panel**: Protected by an API key and internal IP whitelist.

## Installation & Setup

### 1. Prerequisites
Ensure you have Node.js and MongoDB installed on the production server.

### 2. Install Dependencies
You need to install dependencies for all three projects:
```bash
# Backend
cd backend
npm install

# User App
cd ../user-app
npm install

# Admin Panel
cd ../admin-panel
npm install
```

### 3. Environment Variables
In the `backend/.env` file, configure your settings:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/company-system
ADMIN_API_KEY=super_secret_admin_key_123
ALLOWED_ADMIN_IPS=127.0.0.1,::1
NODE_ENV=production
```

### 4. Running the System
We recommend using **PM2** for process management to ensure the system survives restarts and power failures.

**For Windows:**
Simply run the startup batch script. It will globally install pm2, start the services, and save the startup configuration:
```bash
deploy\windows-start.bat
```

**For Linux:**
```bash
sudo npm install -g pm2
pm2 start deploy/pm2.config.js
pm2 save
pm2 startup
```

Alternatively, you can manually build the frontend apps and serve them via Nginx/Apache.

## Accessing the Apps
- **User App**: Runs on port `3000` (e.g., `http://localhost:3000`)
- **Admin Panel**: Runs on port `4000` (e.g., `http://localhost:4000`)
- **API/Sockets**: Runs on port `5000`

### Admin Login
When you visit the Admin Panel, use the API key defined in your `backend/.env` file (default: `super_secret_admin_key_123`).

## License Generation
On the first boot, the system will automatically generate a `license.json` bound to your current server's hardware fingerprint in the `backend/` directory.

If you move the project to a new server, the fingerprint will change, and the system will refuse to boot until a new valid license is provided.
