/* Express тиркемеси. Тесттер муну түз колдонот (server.js'сиз). */
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { createAuth } from './middleware/auth.js';
import { frontendStatic } from './middleware/static.js';
import { errorHandler, notFound } from './middleware/error.js';
import { apiRoutes } from './routes/index.js';
import { createNotifier } from './services/notifyService.js';

export function createApp({ db, config, ai, notify = createNotifier(config) }) {
  const app = express();
  const auth = createAuth({ db, config });
  const ctx = { db, config, ai, auth, notify };
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy); // Render/Nginx артында чыныгы IP (rate limit үчүн)

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'default-src': ["'self'"], 'script-src': ["'self'"], 'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'], 'img-src': ["'self'", 'data:', 'blob:'], 'connect-src': ["'self'"],
        'frame-ancestors': ["'none'"], 'base-uri': ["'self'"], 'form-action': ["'self'"], 'object-src': ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-site' }, // localhost:5173 профилдин сүрөтүн localhost:5000'ден ала алсын
  }));
  // CORS: CLIENT_URL'деги даректер гана (иштеп чыгууда http://localhost:5173)
  app.use('/api', cors({ origin: (o, cb) => cb(null, !o || config.clientUrls.includes(o)), credentials: true, maxAge: 600 }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: config.apiRateLimit ?? 300, standardHeaders: 'draft-8', legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: 'too_many' }) }));
  app.use('/api', express.json({ limit: '300kb' }));
  app.use(cookieParser());

  app.use('/api', apiRoutes(ctx));
  app.use('/api', notFound);
  const web = config.frontendDist && frontendStatic({ dist: config.frontendDist, auth });
  // /admin жана /admin/login даректери сайттын ички бетине өтөт (сайт # менен иштейт)
  app.get(['/admin', '/admin/login'], (req, res) => res.redirect(302, req.path === '/admin' ? '/#admin' : '/#admin/login'));
  if (web) app.use(web);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
