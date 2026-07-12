module.exports = {
  apps: [{
    name: "Engineering-Admin-Panel",
    script: "node_modules/vite/bin/vite.js",
    args: "--port 4000 --host 0.0.0.0",
    cwd: __dirname,
    env: {
      NODE_ENV: "development",
    },
  }],
};
