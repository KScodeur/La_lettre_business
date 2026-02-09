// Configuration PM2 pour LLB-v2 en Production
// Backend uniquement - Frontend servi par Apache

module.exports = {
  apps: [
    {
      name: 'llb2-backend',
      script: 'npm',
      args: 'run start',
      cwd: '/var/www/html/LLB-v2/server',
      interpreter: 'none',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: '4000',
      },
      error_file: '/var/log/pm2/llb2-backend-error.log',
      out_file: '/var/log/pm2/llb2-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '1G',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
    },
  ],
};
