import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  MONGODB_URI: z.string().trim().optional().default(''),
  CORS_ORIGIN: z.string().trim().default('*'),
  JWT_ACCESS_SECRET: z.string().trim().optional().default(''),
  JWT_ACCESS_EXPIRES_IN: z.string().trim().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),
  LOCAL_UPLOAD_DIR: z.string().trim().default('uploads'),
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional().default(''),
  CLOUDINARY_API_KEY: z.string().trim().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().trim().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  if (!data.MONGODB_URI) {
    console.error('MONGODB_URI is required in production.');
    process.exit(1);
  }
  if (!data.JWT_ACCESS_SECRET || data.JWT_ACCESS_SECRET.length < 32) {
    console.error('JWT_ACCESS_SECRET (min 32 chars) is required in production.');
    process.exit(1);
  }
}

export const env = {
  ...data,
  JWT_ACCESS_SECRET: data.JWT_ACCESS_SECRET || 'dev-only-insecure-secret-do-not-use-in-prod',
  isProduction: data.NODE_ENV === 'production',
  isTest: data.NODE_ENV === 'test',
  corsOrigins:
    data.CORS_ORIGIN === '*'
      ? '*'
      : data.CORS_ORIGIN.split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
};
