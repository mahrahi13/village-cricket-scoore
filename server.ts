import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getAppCheck } from 'firebase-admin/app-check';
import { createApiApp } from './serverApp.ts';
import type { FirebaseAppletConfig } from './serverApp.ts';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig: FirebaseAppletConfig = fs.existsSync(configPath)
  ? JSON.parse(fs.readFileSync(configPath, 'utf8'))
  : { projectId: process.env.FIREBASE_PROJECT_ID || '' };

const effectiveProjectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
const resolvedConfig: FirebaseAppletConfig = {
  ...firebaseConfig,
  projectId: effectiveProjectId,
};

const adminApp =
  resolvedConfig.projectId && resolvedConfig.projectId !== 'remixed-project-id'
    ? getApps().length
      ? getApp()
      : initializeApp({ projectId: resolvedConfig.projectId })
    : null;

const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL || 'mahrahi774@gmail.com';
const enforceAppCheck = process.env.ENFORCE_APP_CHECK === 'true';

function parsePositiveIntEnv(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

async function startServer(): Promise<void> {
  const app = createApiApp({
    firebaseConfig: resolvedConfig,
    initialAdminEmail,
    enforceAppCheck,
    rateLimitOptions: {
      windowMs: 60_000,
      publicMax: parsePositiveIntEnv(process.env.RATE_LIMIT_PUBLIC_MAX, 120),
      authMax: parsePositiveIntEnv(process.env.RATE_LIMIT_AUTH_MAX, 30),
      writeMax: parsePositiveIntEnv(process.env.RATE_LIMIT_WRITE_MAX, 90),
    },
    verifyIdToken: async (idToken: string) => {
      if (!adminApp) throw new Error('Firebase Admin SDK is not initialized.');
      return getAuth(adminApp).verifyIdToken(idToken);
    },
    verifyAppCheckToken: async (token: string) => {
      if (!adminApp) throw new Error('Firebase Admin SDK is not initialized.');
      await getAppCheck(adminApp).verifyToken(token);
    },
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  const server: http.Server = app.listen(port, '0.0.0.0', () => {
    console.log(`Village Cricket Live server listening on port ${port}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
