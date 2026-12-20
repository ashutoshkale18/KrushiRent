import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import type { JwtPayload, UserRole } from '../types/index.js';

export const generateTokens = (userId: string, role: UserRole | string) => {
  const accessToken = jwt.sign(
    { id: userId, role, type: 'access' },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessExpiry as jwt.SignOptions['expiresIn'] }
  );

  const refreshToken = jwt.sign(
    { id: userId, role, type: 'refresh' },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiry as jwt.SignOptions['expiresIn'] }
  );

  return { accessToken, refreshToken };
};

export const verifyToken = (token: string, type: 'access' | 'refresh'): JwtPayload => {
  const secret = type === 'access' ? config.jwt.accessSecret : config.jwt.refreshSecret;
  return jwt.verify(token, secret) as JwtPayload;
};
