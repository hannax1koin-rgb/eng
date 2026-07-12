module.exports = {
  apps: [
    {
      name: 'Engineering-Backend',
      script: 'server.js',
      cwd: './Engineering-System-Backend-main',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    },
    {
      name: 'Engineering-Frontend',
      script: 'node_modules/vite/bin/vite.js',
      args: '--port 5174 --host 0.0.0.0',
      cwd: './Engineering-System-Frontend-main',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false
    },
    {
      name: 'Engineering-Admin-Panel',
      script: 'node_modules/vite/bin/vite.js',
      args: '--port 4000',
      cwd: './company-system/admin-panel',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false
    }
  ]
};
