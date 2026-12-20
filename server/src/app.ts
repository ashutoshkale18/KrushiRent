import express, { Express, Request, Response } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/index.js';
import { globalErrorHandler } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { ApiError } from './utils/ApiError.js';

// Import Routes
import authRoutes from './routes/auth.routes.js';
import equipmentRoutes from './routes/equipment.routes.js';
import supplierRoutes from './routes/supplier.routes.js';
import categoryRoutes from './routes/category.routes.js';
import locationRoutes from './routes/location.routes.js';
import searchRoutes from './routes/search.routes.js';
import requestRoutes from './routes/request.routes.js';
import adminRoutes from './routes/admin.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import importRoutes from './routes/import.routes.js';
import userRoutes from './routes/user.routes.js';
import contactRoutes from './routes/contact.routes.js';
import dealRoutes from './routes/deal.routes.js';
import supplierPanelRoutes from './routes/supplier-panel.routes.js';
import adminUserRoutes from './routes/admin-user.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import transactionRoutes from './routes/transaction.routes.js';
import supplierRequestRoutes from './routes/supplier-request.routes.js';

import compression from 'compression';

const app: Express = express();

// Trust first proxy (Nginx, Render, Railway, Cloudflare) for accurate rate limiting
app.set('trust proxy', 1);

// 1. Global Middleware
// Compress all HTTP response bodies
app.use(compression());

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// CORS
app.use(
  cors({
    origin: config.clientUrl,
    credentials: true,
  })
);

// Logging
if (config.isDevelopment()) {
  app.use(morgan('dev'));
}

// Body parsers
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Strip MongoDB operator keys ($gt, $ne, etc.) from user-supplied body/query/params
function stripNoSqlOperators(obj: unknown): void {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach(stripNoSqlOperators);
    return;
  }
  const record = obj as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete record[key];
    } else {
      stripNoSqlOperators(record[key]);
    }
  }
}

app.use((req, _res, next) => {
  stripNoSqlOperators(req.body);
  stripNoSqlOperators(req.query);
  stripNoSqlOperators(req.params);
  next();
});

// Apply rate limiting to all /api routes
app.use('/api', apiLimiter);

// 2. Routes
app.get('/health', (_req: Request, res: Response) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    message: dbReady ? 'KrushiRent API is running' : 'Database connection unavailable',
  });
});

const API_PREFIX = '/api/v1';

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/equipment`, equipmentRoutes);
app.use(`${API_PREFIX}/suppliers`, supplierRoutes);
app.use(`${API_PREFIX}/categories`, categoryRoutes);
app.use(`${API_PREFIX}/locations`, locationRoutes);
app.use(`${API_PREFIX}/search`, searchRoutes);
app.use(`${API_PREFIX}/equipment-requests`, requestRoutes);
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);
app.use(`/api/admin`, adminRoutes);
app.use(`${API_PREFIX}/admin/import`, importRoutes);
app.use(`/api/admin/import`, importRoutes);
app.use(`${API_PREFIX}/upload`, uploadRoutes);
app.use(`${API_PREFIX}/contact`, contactRoutes);
app.use(`${API_PREFIX}/rental-deals`, dealRoutes);
app.use(`${API_PREFIX}/supplier-panel`, supplierPanelRoutes);
app.use(`/api/supplier-panel`, supplierPanelRoutes);
app.use(`${API_PREFIX}/admin/users`, adminUserRoutes);
app.use(`/api/admin/users`, adminUserRoutes);
app.use(`${API_PREFIX}/notifications`, notificationRoutes);
app.use(`/api/notifications`, notificationRoutes);
app.use(`${API_PREFIX}/transactions`, transactionRoutes);
app.use(`/api/transactions`, transactionRoutes);
app.use(`${API_PREFIX}/supplier`, supplierRequestRoutes);
app.use(`/api/supplier`, supplierRequestRoutes);

// 3. Handle undefined routes
app.use((req: Request, res: Response, next) => {
  next(new ApiError(404, `Can't find ${req.originalUrl} on this server!`));
});

// 4. Global Error Handler
app.use(globalErrorHandler);

export { app };
