// The pages visitors see: homepage, categories, products, sitemap and robots.

import { Router } from 'express';
import { config } from '../config.js';
import { escapeHtml } from '../lib/html.js';
import {
  findPublishedBySlug,
  listCategories,
  listPublished,
  listSitemapEntries,
} from '../lib/products.js';
import { SLUG_PATTERN } from '../lib/slug.js';
import { CUSTOM_PAGE_SANDBOX, customProductPage } from '../views/custom-product.js';
import { listingPage } from '../views/listing.js';
import { productPage } from '../views/product.js';

export const publicRouter = Router();

// Vercel keeps a copy of each page for 60 seconds: fast pages, and your
// changes appear within about a minute.
const cacheBriefly = (res) => res.set('Cache-Control', 'public, max-age=0, s-maxage=60');

function pageNumber(req) {
  const page = Number(req.query.page);
  return Number.isInteger(page) && page >= 1 && page <= 10000 ? page : 1;
}

publicRouter.get('/', async (req, res, next) => {
  const page = pageNumber(req);
  const [{ products, hasNext }, categories] = await Promise.all([
    listPublished({ page }),
    listCategories(),
  ]);
  if (page > 1 && products.length === 0) return next(); // 404

  cacheBriefly(res);
  res.send(
    listingPage({
      title: config.siteName,
      description: config.siteDescription,
      heading: 'Latest picks',
      intro: config.siteDescription,
      path: '/',
      products,
      page,
      hasNext,
      categories,
    })
  );
});

publicRouter.get('/category/:slug', async (req, res, next) => {
  const page = pageNumber(req);
  const categories = await listCategories();
  const category = categories.find((item) => item.slug === req.params.slug);
  if (!category) return next();

  const { products, hasNext } = await listPublished({ page, categorySlug: category.slug });
  if (products.length === 0) return next();

  cacheBriefly(res);
  res.send(
    listingPage({
      title: `${category.name} | ${config.siteName}`,
      description: `Browse our ${category.name} picks, each with honest pros and cons.`,
      heading: category.name,
      path: `/category/${category.slug}`,
      products,
      page,
      hasNext,
      categories,
      activeCategory: category.slug,
    })
  );
});

publicRouter.get('/product/:slug', async (req, res, next) => {
  if (!SLUG_PATTERN.test(req.params.slug)) return next();

  const [product, categories] = await Promise.all([
    findPublishedBySlug(req.params.slug),
    listCategories(),
  ]);
  if (!product) return next(); // unknown or unpublished

  cacheBriefly(res);
  // Did you upload your own page for this product? Then that is the page.
  if (product.custom_html) {
    res.set('Content-Security-Policy', `sandbox ${CUSTOM_PAGE_SANDBOX}`);
    return res.send(customProductPage({ product }));
  }
  const sameCategory = await listPublished({ categorySlug: product.category_slug });
  const related = sameCategory.products.filter((item) => item.slug !== product.slug).slice(0, 4);
  res.send(productPage({ product, categories, related }));
});

publicRouter.get('/sitemap.xml', async (req, res) => {
  const entries = await listSitemapEntries();
  const paths = [
    '/',
    ...new Set(entries.map((entry) => `/category/${entry.category_slug}`)),
    ...entries.map((entry) => `/product/${entry.slug}`),
  ];
  const urls = paths
    .map((path) => `  <url><loc>${escapeHtml(config.siteUrl + path)}</loc></url>`)
    .join('\n');

  cacheBriefly(res);
  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
    );
});

publicRouter.get('/robots.txt', (req, res) => {
  cacheBriefly(res);
  res
    .type('text/plain')
    .send(`User-agent: *\nDisallow: /admin\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
});
