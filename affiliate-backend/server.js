// The starting point of the app. Vercel looks for this file, and on your
// computer `npm run dev` runs it. It connects the admin panel, the public
// pages and the error pages together.

import express from 'express';
import { fileURLToPath } from 'node:url';
import { config } from './src/config.js';
import { adminRouter } from './src/routes/admin.js';
import { publicRouter } from './src/routes/public.js';
import { errorPage, notFoundPage } from './src/views/error.js';

const app = express();

app.disable('x-powered-by');
// Vercel sits in front of the app. This lets Express see the real visitor
// address and whether the connection is HTTPS.
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

// Serves CSS, JS and the favicon on your computer.
// On Vercel, everything in /public is served automatically.
app.use((req, res, next) => {
  if ((req.method === 'GET' || req.method === 'HEAD') && req.path.length > 1 && req.path.endsWith('/')) {
    const query = req.originalUrl.slice(req.path.length);
    return res.redirect(301, req.path.replace(/\/+$/, '') + query);
  }
  next();
});

app.use(express.static(fileURLToPath(new URL('./public', import.meta.url)), { index: false }));

app.use('/admin', adminRouter);
app.use(publicRouter);

// Nothing above matched, so the page does not exist.
app.use((req, res) => {
  res.status(404).set('Cache-Control', 'no-store').send(notFoundPage());
});

// Anything that crashed ends up here. Details go to the log, not to visitors.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).set('Cache-Control', 'no-store').send(errorPage(status));
});

export default app;

// Vercel runs the exported app itself. Everywhere else, start listening.
if (!process.env.VERCEL) {
  app.listen(config.port, (error) => {
    if (error) throw error;
    console.log(`Site:  http://localhost:${config.port}`);
    console.log(`Admin: http://localhost:${config.port}/admin`);
  });
}
