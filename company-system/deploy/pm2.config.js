module.exports = {
  apps: [
    {
      name: 'company-system-backend',
      script: './backend/server.js',
      cwd: './',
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
      name: 'company-system-user-app',
      script: 'npm',
      args: 'run preview',
      cwd: './user-app',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      instances: 1,
      autorestart: true,
      watch: false
    },
    {
      name: 'company-system-admin-panel',
      script: 'npm',
      args: 'run preview',
      cwd: './admin-panel',
      env: {
        NODE_ENV: 'production',
        PORT: 4000,
      },
      instances: 1,
      autorestart: true,
      watch: false
    }
  ]
};
