// The admin login. After the right password, your browser gets a signed
// cookie that lasts 7 days. Nobody can forge it without SESSION_SECRET,
// and changing your password logs out every old session.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

const COOKIE_NAME = 'admin_session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

// Compares two secrets without leaking hints through timing.
const sha256 = (value) => createHash('sha256').update(value).digest();
const sameSecret = (a, b) => timingSafeEqual(sha256(a), sha256(b));

const sign = (expires) =>
  createHmac('sha256', config.sessionSecret)
    .update(`${expires}.${config.adminPassword}`)
    .digest('base64url');

const cookieOptions = (req) => ({
  httpOnly: true, // page scripts cannot read it
  secure: req.secure, // HTTPS only when the site runs on HTTPS
  sameSite: 'strict', // other websites cannot send it
  path: '/admin',
});

function readCookie(req, name) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

export const passwordMatches = (candidate) =>
  typeof candidate === 'string' && sameSecret(candidate, config.adminPassword);

export function startSession(req, res) {
  const expires = String(Date.now() + SESSION_MS);
  res.cookie(COOKIE_NAME, `${expires}.${sign(expires)}`, {
    ...cookieOptions(req),
    maxAge: SESSION_MS,
  });
}

export function endSession(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions(req));
}

export function isLoggedIn(req) {
  const [expires, signature] = readCookie(req, COOKIE_NAME).split('.');
  if (!expires || !signature) return false;
  return sameSecret(signature, sign(expires)) && Number(expires) > Date.now();
}

export function requireLogin(req, res, next) {
  if (isLoggedIn(req)) return next();
  res.redirect(303, '/admin/login');
}

// Rejects form posts that come from any other website.
export function sameOriginOnly(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const origin = req.get('origin');
  if (origin && URL.canParse(origin) && new URL(origin).host === req.get('host')) {
    return next();
  }
  res.status(403).type('text').send('Request blocked: it did not come from this site.');
}

// Slows down password guessing: 5 wrong tries, then a 15 minute pause.
// The count is kept in memory, so on Vercel it is a speed bump rather than a
// wall. A long, unique password is your real protection.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map();

export function isBlocked(address) {
  const entry = failures.get(address);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    failures.delete(address);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordFailure(address) {
  const entry = failures.get(address);
  if (entry && Date.now() <= entry.resetAt) entry.count += 1;
  else failures.set(address, { count: 1, resetAt: Date.now() + WINDOW_MS });
}

export const clearFailures = (address) => failures.delete(address);
