// The private admin panel: log in, list products, add, edit, publish,
// preview and delete.

import express, { Router } from 'express';
import { setTimeout as wait } from 'node:timers/promises';
import {
  clearFailures,
  endSession,
  isBlocked,
  isLoggedIn,
  passwordMatches,
  recordFailure,
  requireLogin,
  sameOriginOnly,
  startSession,
} from '../lib/auth.js';
import {
  createProduct,
  deleteProduct,
  findById,
  listAll,
  listCategories,
  listCategoryNames,
  updateProduct,
} from '../lib/products.js';
import { EMPTY_FORM, parseProductForm, toFormValues } from '../lib/validate.js';
import { formPage } from '../views/admin/form.js';
import { listPage } from '../views/admin/list.js';
import { loginPage } from '../views/admin/login.js';
import { productPage } from '../views/product.js';

export const adminRouter = Router();

// Admin pages are never cached, never indexed by Google, and only load
// scripts and styles from this site.
adminRouter.use((req, res, next) => {
  res.set({
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'same-origin',
    'Content-Security-Policy':
      "default-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  });
  next();
});

adminRouter.use(express.urlencoded({ extended: false, limit: '200kb' }));
adminRouter.use(sameOriginOnly);

// ── Log in (the only pages open without a password) ───────────────────

adminRouter.get('/login', (req, res) => {
  if (isLoggedIn(req)) return res.redirect(303, '/admin');
  res.send(loginPage());
});

adminRouter.post('/login', async (req, res) => {
  if (isBlocked(req.ip)) {
    return res
      .status(429)
      .send(loginPage({ error: 'Too many wrong tries. Wait 15 minutes, then try again.' }));
  }
  if (!passwordMatches(req.body?.password)) {
    recordFailure(req.ip);
    await wait(800); // makes guessing slow
    return res.status(401).send(loginPage({ error: 'Wrong password.' }));
  }
  clearFailures(req.ip);
  startSession(req, res);
  res.redirect(303, '/admin');
});

// ── Everything below requires being logged in ─────────────────────────

adminRouter.use(requireLogin);

adminRouter.post('/logout', (req, res) => {
  endSession(req, res);
  res.redirect(303, '/admin/login');
});

adminRouter.get('/', async (req, res) => {
  res.send(listPage({ products: await listAll(), message: req.query.msg }));
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Looks up the product named in the address before the next step runs.
async function loadProduct(req, res, next) {
  const product = UUID.test(req.params.id) ? await findById(req.params.id) : null;
  if (!product) return res.redirect(303, '/admin?msg=missing');
  res.locals.product = product;
  next();
}

// Creates a new product, or updates the loaded one.
async function saveProduct(req, res) {
  const existing = res.locals.product;
  const { values, product, errors, fieldErrors } = parseProductForm(req.body ?? {}, existing);

  const showFormAgain = async (problems) =>
    res.status(422).send(
      formPage({
        values,
        ...problems,
        existing,
        categories: await listCategoryNames(),
      })
    );

  if (errors.length > 0) return showFormAgain({ errors, fieldErrors });

  let saved;
  try {
    saved = existing
      ? await updateProduct(existing.id, product)
      : await createProduct(product);
  } catch (error) {
    // 23505 = "this value must be unique". Only the slug has that rule.
    if (error.code === '23505') {
      const message = `Another product already uses /product/${product.slug}. Change the URL slug.`;
      return showFormAgain({ errors: [message], fieldErrors: { slug: message } });
    }
    throw error;
  }

  if (!saved) return res.redirect(303, '/admin?msg=missing');
  res.redirect(303, `/admin/products/${saved.id}/edit?msg=saved`);
}

adminRouter.get('/products/new', async (req, res) => {
  res.send(formPage({ values: EMPTY_FORM, categories: await listCategoryNames() }));
});

adminRouter.post('/products', saveProduct);

adminRouter.get('/products/:id/edit', loadProduct, async (req, res) => {
  const { product } = res.locals;
  res.send(
    formPage({
      values: toFormValues(product),
      existing: product,
      categories: await listCategoryNames(),
      message: req.query.msg,
    })
  );
});

adminRouter.post('/products/:id', loadProduct, saveProduct);

// Shows a draft exactly as visitors would see it.
adminRouter.get('/products/:id/preview', loadProduct, async (req, res) => {
  res.send(
    productPage({
      product: res.locals.product,
      categories: await listCategories(),
      preview: true,
    })
  );
});

adminRouter.post('/products/:id/publish', loadProduct, async (req, res) => {
  const published = req.body?.published === 'true';
  await updateProduct(res.locals.product.id, { published });
  res.redirect(303, `/admin?msg=${published ? 'published' : 'unpublished'}`);
});

adminRouter.post('/products/:id/delete', loadProduct, async (req, res) => {
  await deleteProduct(res.locals.product.id);
  res.redirect(303, '/admin?msg=deleted');
});
