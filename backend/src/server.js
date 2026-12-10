const { config, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

async function start() {
  validateEnv();
  await connectDB();

  const server = app.listen(config.port, () => {
    console.log(`SkillBridge API listening on port ${config.port} (${config.env})`);
  });

  // Graceful shutdown (Render sends SIGTERM on redeploy).
  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
