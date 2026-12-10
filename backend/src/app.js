const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { config } = require('./config/env');
const routes = require('./routes');
const healthRoutes = require('./routes/health.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

const app = express();

// Render/Vercel sit behind a proxy; needed so rate limiting sees the real client IP.
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (no Origin header) and allowlisted origins.
      if (!origin || config.clientOrigins.includes(origin)) return callback(null, true);
      return callback(new AppError('Origin not allowed by CORS policy', 403));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
if (config.env !== 'test') app.use(morgan(config.isProduction ? 'combined' : 'dev'));

// Global rate limit (stricter limits for auth routes are added in the auth module).
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later.' },
  })
);

// Root-level /health for hosting platform checks / uptime pings; versioned API below.
app.use('/health', healthRoutes);
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
