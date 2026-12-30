import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const rawOrigins = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';

export const ENV = {
  PORT: Number.parseInt(process.env.PORT || '5000', 10),
  CORS_ORIGINS: rawOrigins
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  DB_PATH: path.resolve(process.cwd(), process.env.DB_PATH || './data/nexmove.db'),
  NODE_ENV: process.env.NODE_ENV || 'development',
};
