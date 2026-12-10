const { getDbState } = require('../config/db');
const { config } = require('../config/env');

// Liveness + dependency status. Returns 200 whenever the API process is up;
// "status" is "degraded" if the database is not connected, so a brief DB blip
// does not make the host (Render) restart the service.
exports.getHealth = (req, res) => {
  const database = getDbState();
  res.status(200).json({
    success: true,
    status: database === 'connected' ? 'ok' : 'degraded',
    service: 'skillbridge-api',
    environment: config.env,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
  });
};
