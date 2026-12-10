const mongoose = require('mongoose');
const { config } = require('./env');

async function connectDB() {
  // Fail fast (10s) with a clear error instead of hanging if the URI/network is wrong.
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected (db: ${mongoose.connection.name})`);
}

async function disconnectDB() {
  await mongoose.disconnect();
}

// Human-readable connection state for the health endpoint.
function getDbState() {
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, disconnectDB, getDbState };
