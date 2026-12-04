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
import { MAX_IMAGE_BYTES, storeImage } from '../lib/images.js';
import {
  createProduct,
  deleteProduct,
  findById,
  listAll,
  listCategories,
  listCategoryNames,
  listPublished,
  updateProduct,
} from '../lib/products.js';
import { EMPTY_FORM, parseProductForm, toFormValues } from '../lib/validate.js';
import { formPage } from '../views/admin/form.js';
import { adminLayout } from '../views/admin/layout.js';
import { dashboardPage } from '../views/admin/dashboard.js';
import { listPage } from '../views/admin/list.js';
import { categoriesPage, sitePagesPage } from '../views/admin/store-pages.js';
import { loginPage } from '../views/admin/login.js';
import { CUSTOM_PAGE_SANDBOX, customPreviewFrame, customProductPage } from '../views/custom-product.js';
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

// Large enough for a product form with your own HTML page in it.
adminRouter.use(express.urlencoded({ extended: false, limit: '2mb' }));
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

// Photo upload: the browser sends one picture at a time.
adminRouter.post('/images', express.raw({ type: 'image/*', limit: MAX_IMAGE_BYTES }), async (req, res) => {
  try {
    const url = await storeImage(req.body);
    if (!url) return res.status(415).json({ error: 'That file is not a JPG, PNG, WebP or GIF photo.' });
    res.json({ url });
  } catch (error) {
    console.error(error);
    // Only you can reach this address, so the reason is safe to show.
    res.status(502).json({ error: `The photo could not be stored. ${error.message}` });
  }
});

adminRouter.get('/', async (req, res) => {
  // Older links such as /admin?msg=deleted go to the product list.
  if (req.query.msg) return res.redirect(303, `/admin/products?msg=${encodeURIComponent(req.query.msg)}`);
  res.send(dashboardPage({ products: await listAll() }));
});

const text = (value) => (typeof value === 'string' ? value.slice(0, 100) : '');

adminRouter.get('/products', async (req, res) => {
  res.send(
    listPage({
      products: await listAll(),
      message: req.query.msg,
      status: text(req.query.status),
      search: text(req.query.q).trim(),
    })
  );
});

adminRouter.get('/categories', async (req, res) => {
  res.send(categoriesPage({ products: await listAll() }));
});

adminRouter.get('/pages', (req, res) => {
  res.send(sitePagesPage());
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Looks up the product named in the address before the next step runs.
async function loadProduct(req, res, next) {
  const product = UUID.test(req.params.id) ? await findById(req.params.id) : null;
  if (!product) return res.redirect(303, '/admin/products?msg=missing');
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
    // PGRST204 = the database has no column for it yet.
    if (error.code === 'PGRST204') {
      const message =
        'Your database needs an update before it can save this. In the Supabase SQL Editor, run the file supabase/update-2026-12.sql (it deletes nothing), then save again.';
      return showFormAgain({ errors: [message] });
    }
    throw error;
  }

  if (!saved) return res.redirect(303, '/admin/products?msg=missing');
  res.redirect(303, `/admin/products/${saved.id}/edit?msg=saved`);
}

adminRouter.get('/products/new', async (req, res) => {
  // "Add" on the Categories page fills in the category.
  const values = { ...EMPTY_FORM, category: text(req.query.category) };
  res.send(formPage({ values, categories: await listCategoryNames() }));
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
  const { product } = res.locals;
  if (product.custom_html) {
    return res.send(
      adminLayout({ title: 'Preview', section: 'products', exact: false, body: customPreviewFrame(product) })
    );
  }
  res.send(productPage({ product, categories: await listCategories(), preview: true }));
});

// Your own page, shown inside the preview frame above.
adminRouter.get('/products/:id/preview/page', loadProduct, async (req, res) => {
  const { product } = res.locals;
  if (!product.custom_html) return res.redirect(303, `/admin/products/${product.id}/preview`);
  const [{ products }, categories] = await Promise.all([listPublished(), listCategories()]);
  res.set({
    'Content-Security-Policy': `sandbox ${CUSTOM_PAGE_SANDBOX}; frame-ancestors 'self'`,
    'X-Frame-Options': 'SAMEORIGIN',
  });
  res.send(customProductPage({ product, preview: true, siteLinks: { products, categories } }));
});

adminRouter.post('/products/:id/publish', loadProduct, async (req, res) => {
  const published = req.body?.published === 'true';
  await updateProduct(res.locals.product.id, { published });
  res.redirect(303, `/admin/products?msg=${published ? 'published' : 'unpublished'}`);
});

adminRouter.post('/products/:id/delete', loadProduct, async (req, res) => {
  await deleteProduct(res.locals.product.id);
  res.redirect(303, '/admin/products?msg=deleted');
});
