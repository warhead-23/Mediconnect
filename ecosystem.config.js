module.exports = {
  apps: [{
    name: 'shadani-clinic',
    script: './server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 5000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: '/var/log/pm2/shadani-clinic-error.log',
    out_file: '/var/log/pm2/shadani-clinic-out.log',
    log_file: '/var/log/pm2/shadani-clinic.log',
    time: true,
    max_restarts: 5,
    restart_delay: 4000,
    watch: false,
    ignore_watch: ['node_modules', 'logs', '*.log'],
    max_memory_restart: '500M'
  }]
};