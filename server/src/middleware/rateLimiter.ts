import { rateLimit } from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test' ? 5000 : 200,
  standardHeaders: 'draft-7', 
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP, please try again after 15 minutes'
    }
  }
});

export const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test' ? 500 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many login attempts from this IP, please try again after an hour'
    }
  }
});

export const publicFormLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test' ? 500 : 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many submissions from this IP, please try again later'
    }
  }
});
