// Configuration PM2 pour LLB-v2
// Hot reload activé pour le frontend et le backend

module.exports = {
  apps: [
    {
      name: 'llb2-frontend',
      script: 'npm',
      args: 'run dev',
      cwd: '/var/www/html/LLB-v2',
      interpreter: 'none',
      watch: false, // Vite gère son propre hot reload
      env: {
        NODE_ENV: 'development',
        VITE_API_BASE_URL: 'https://app1.business-newsletter.com/api',
      },
      error_file: '/var/log/pm2/llb2-frontend-error.log',
      out_file: '/var/log/pm2/llb2-frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '500M',
    },
    {
      name: 'llb2-backend',
      script: 'npm',
      args: 'run dev',
      cwd: '/var/www/html/LLB-v2/server',
      interpreter: 'none',
      watch: false, // ts-node-dev gère son propre hot reload
      env: {
        NODE_ENV: 'development',
        PORT: '4000',
      },
      error_file: '/var/log/pm2/llb2-backend-error.log',
      out_file: '/var/log/pm2/llb2-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '500M',
    },
  ],
};
