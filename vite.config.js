// Admin password is read ONLY on the server side (vite.config.js middleware / serverless API).
// NEVER prefix ADMIN_PASSWORD with VITE_ so it is never bundled into frontend JavaScript.

import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'node:crypto';

function createAdminAuthPlugin(env) {
  const cookieName = 'esc2026_admin_session';
  const sessionSecret =
    env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    crypto.randomBytes(32).toString('hex');

  function getAdminPassword() {
    return env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '';
  }

  function signToken(payload) {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto.createHmac('sha256', sessionSecret).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  function verifyToken(token) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac('sha256', sessionSecret).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (!payload.exp || Date.now() > payload.exp) return null;
      return payload;
    } catch {
      return null;
    }
  }

  function parseCookies(header) {
    const out = {};
    if (!header) return out;
    header.split(';').forEach((part) => {
      const idx = part.indexOf('=');
      if (idx === -1) return;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    });
    return out;
  }

  function readJsonBody(req) {
    return new Promise((resolve, reject) => {
      let raw = '';
      req.on('data', (chunk) => {
        raw += chunk;
        if (raw.length > 10000) {
          reject(new Error('Payload too large'));
          req.destroy();
        }
      });
      req.on('end', () => {
        try {
          resolve(raw ? JSON.parse(raw) : {});
        } catch (err) {
          reject(err);
        }
      });
      req.on('error', reject);
    });
  }

  function sendJson(res, status, data, extraHeaders = {}) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    Object.entries(extraHeaders).forEach(([k, v]) => res.setHeader(k, v));
    res.end(JSON.stringify(data));
  }

  function attachMiddleware(middlewares) {
    middlewares.use(async (req, res, next) => {
      const url = (req.url || '').split('?')[0];
      if (!url.startsWith('/api/admin/')) {
        return next();
      }

      if (url === '/api/admin/session' && req.method === 'GET') {
        const cookies = parseCookies(req.headers.cookie);
        const payload = verifyToken(cookies[cookieName]);
        const configured = Boolean(getAdminPassword());
        return sendJson(res, 200, {
          authenticated: Boolean(payload),
          configured,
          expiresAt: payload?.exp || null,
        });
      }

      if (url === '/api/admin/login' && req.method === 'POST') {
        const expected = getAdminPassword();
        if (!expected) {
          return sendJson(res, 503, {
            authenticated: false,
            error:
              'ADMIN_PASSWORD is not configured on the server. Add ADMIN_PASSWORD to your .env file and restart the server.',
          });
        }

        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { authenticated: false, error: 'Invalid JSON request body.' });
        }

        const provided = String(body.password || '');
        const hashA = crypto.createHash('sha256').update(provided).digest();
        const hashB = crypto.createHash('sha256').update(expected).digest();
        if (!crypto.timingSafeEqual(hashA, hashB)) {
          return sendJson(res, 401, { authenticated: false, error: 'Invalid administrator password.' });
        }

        const exp = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
        const token = signToken({ role: 'admin', exp });
        const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
        return sendJson(
          res,
          200,
          { authenticated: true, expiresAt: exp },
          {
            'Set-Cookie': `${cookieName}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${secure}`,
          }
        );
      }

      if (url === '/api/admin/logout' && req.method === 'POST') {
        return sendJson(
          res,
          200,
          { authenticated: false },
          {
            'Set-Cookie': `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`,
          }
        );
      }

      return sendJson(res, 404, { error: 'Not found' });
    });
  }

  return {
    name: 'esc2026-admin-auth',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const base =
    process.env.VITE_BASE_PATH ||
    (process.env.GITHUB_PAGES === 'true' ? '/EmployabilityQuiz1/' : '/');
  return {
    base,
    plugins: [react(), createAdminAuthPlugin(env)],
    server: {
      host: true, // Allow classroom smartphones on the same Wi-Fi/LAN to connect
      port: 5173,
    },
    preview: {
      host: true,
      port: 4173,
    },
  };
});
