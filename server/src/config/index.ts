import dotenv from 'dotenv';

dotenv.config();

const requiredEnvVars = [
  'MONGODB_URI',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
] as const;

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

if (process.env['NODE_ENV'] === 'production') {
  const accessSecret = process.env['JWT_ACCESS_SECRET']!;
  const refreshSecret = process.env['JWT_REFRESH_SECRET']!;
  if (
    accessSecret.includes('change_in_production') ||
    refreshSecret.includes('change_in_production') ||
    accessSecret.length < 32 ||
    refreshSecret.length < 32
  ) {
    throw new Error(
      'Production security error: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be strong random strings (>= 32 chars).'
    );
  }
}

export const config = {
  nodeEnv: process.env['NODE_ENV'] || 'development',
  port: parseInt(process.env['PORT'] || '5000', 10),

  mongodb: {
    uri: process.env['MONGODB_URI']!,
  },

  jwt: {
    accessSecret: process.env['JWT_ACCESS_SECRET']!,
    refreshSecret: process.env['JWT_REFRESH_SECRET']!,
    accessExpiry: process.env['JWT_ACCESS_EXPIRY'] || '15m',
    refreshExpiry: process.env['JWT_REFRESH_EXPIRY'] || '7d',
  },

  cloudinary: {
    cloudName: process.env['CLOUDINARY_CLOUD_NAME'] || '',
    apiKey: process.env['CLOUDINARY_API_KEY'] || '',
    apiSecret: process.env['CLOUDINARY_API_SECRET'] || '',
  },

  admin: {
    email: process.env['ADMIN_EMAIL'] || 'admin@krushirent.com',
    password: process.env['ADMIN_PASSWORD'] || 'Admin@123456',
    name: process.env['ADMIN_NAME'] || 'KrushiRent Admin',
  },

  clientUrl: process.env['CLIENT_URL'] || 'http://localhost:5173',

  isDevelopment() {
    return this.nodeEnv === 'development';
  },

  isProduction() {
    return this.nodeEnv === 'production';
  },
} as const;
