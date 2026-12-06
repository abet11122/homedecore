// The pages visitors see: homepage, all products, categories, product pages,
// the information pages, sitemap and robots.

import { Router } from 'express';
import { config } from '../config.js';
import { escapeHtml } from '../lib/html.js';
import {
  findPublishedBySlug,
  listCategories,
  listFeatured,
  listPublished,
  listSitemapEntries,
} from '../lib/products.js';
import { SLUG_PATTERN } from '../lib/slug.js';
import { CUSTOM_PAGE_SANDBOX, customProductPage } from '../views/custom-product.js';
import { homePage } from '../views/home.js';
import { INFO_PAGES } from '../views/layout.js';
import { listingPage } from '../views/listing.js';
import { aboutPage, contactPage, disclosurePage, privacyPage } from '../views/pages.js';
import { productPage } from '../views/product.js';

export const publicRouter = Router();

// Vercel keeps a copy of each page for 60 seconds: fast pages, and your
// changes appear within about a minute.
const cacheBriefly = (res) => res.set('Cache-Control', 'public, max-age=0, s-maxage=60');

function pageNumber(req) {
  const page = Number(req.query.page);
  return Number.isInteger(page) && page >= 1 && page <= 10000 ? page : 1;
}

publicRouter.get('/', async (req, res) => {
  // Old homepage pages (/?page=2) now live on /products.
  if (req.query.page) return res.redirect(301, `/products?page=${pageNumber(req)}`);

  const [featured, { products: newest }, categories] = await Promise.all([
    listFeatured(4),
    listPublished(),
    listCategories(),
  ]);
  const featuredSlugs = new Set(featured.map((product) => product.slug));
  const latest = newest.filter((product) => !featuredSlugs.has(product.slug)).slice(0, 8);

  cacheBriefly(res);
  res.send(homePage({ featured, latest, categories }));
});

publicRouter.get('/products', async (req, res, next) => {
  const page = pageNumber(req);
  const [{ products, hasNext }, categories] = await Promise.all([
    listPublished({ page }),
    listCategories(),
  ]);
  if (page > 1 && products.length === 0) return next(); // 404

  cacheBriefly(res);
  res.send(
    listingPage({
      title: `Home Decor Ideas & Honest Product Picks | ${config.siteName}`,
      description: `Browse every hand-picked home decor product on ${config.siteName}, each with an honest review, pros and cons. Filter by room or category.`,
      eyebrow: 'The collection',
      heading: 'All products',
      intro: 'Every piece we have chosen, newest first, each with honest notes, pros and cons. Choose a category to narrow the list.',
      path: '/products',
      crumbs: [
        ['Home', '/'],
        ['Products', '/products'],
      ],
      products,
      page,
      hasNext,
      categories,
      active: 'products',
    })
  );
});

// About, Contact, Affiliate disclosure and Privacy policy.
for (const [path, page] of [
  ['/about', aboutPage],
  ['/contact', contactPage],
  ['/disclosure', disclosurePage],
  ['/privacy-policy', privacyPage],
]) {
  publicRouter.get(path, async (req, res) => {
    cacheBriefly(res);
    res.send(page({ categories: await listCategories() }));
  });
}

publicRouter.get('/category/:slug', async (req, res, next) => {
  const page = pageNumber(req);
  const categories = await listCategories();
  const category = categories.find((item) => item.slug === req.params.slug);
  // Old blog categories (bedroom, kitchen...) with no products yet.
  if (!category) return res.redirect(301, '/products');

  const { products, hasNext } = await listPublished({ page, categorySlug: category.slug });
  if (products.length === 0) return next();

  cacheBriefly(res);
  res.send(
    listingPage({
      title: `${category.name} Decor Ideas & Honest Reviews | ${config.siteName}`,
      description: `The best ${category.name.toLowerCase()} decor ideas, hand-picked on ${config.siteName}. Each piece has an honest review with pros, cons and key details before you buy.`,
      eyebrow: 'Shop by category',
      heading: category.name,
      intro: `Hand-picked ${category.name.toLowerCase()} pieces, each with honest notes, pros and cons, so you can choose with confidence.`,
      path: `/category/${category.slug}`,
      crumbs: [
        ['Home', '/'],
        ['Products', '/products'],
        [category.name, `/category/${category.slug}`],
      ],
      products,
      page,
      hasNext,
      categories,
      active: category.slug,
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
    const { products } = await listPublished();
    res.set('Content-Security-Policy', `sandbox ${CUSTOM_PAGE_SANDBOX}`);
    return res.send(customProductPage({ product, siteLinks: { products, categories } }));
  }
  // "You may also like": same category first, then the newest from others.
  const [sameCategory, newest] = await Promise.all([
    listPublished({ categorySlug: product.category_slug }),
    listPublished(),
  ]);
  const seen = new Set([product.slug]);
  const related = [...sameCategory.products, ...newest.products]
    .filter((item) => !seen.has(item.slug) && seen.add(item.slug))
    .slice(0, 3);
  res.send(productPage({ product, categories, related }));
});

// The old blog is gone. Its links (Pinterest pins, Google results) now lead
// to the store instead of an error page.
const OLD_BLOG_PAGES = {
  '/disclaimer': '/disclosure',
  '/terms-and-conditions': '/privacy-policy',
  '/cookies': '/privacy-policy',
  '/tags': '/products',
  '/search': '/products',
  '/saved': '/products',
  '/rss.xml': '/',
  '/llms.txt': '/',
};
publicRouter.get(Object.keys(OLD_BLOG_PAGES), (req, res) => res.redirect(301, OLD_BLOG_PAGES[req.path]));
publicRouter.get(['/post/*rest', '/tag/*rest', '/author/*rest', '/tools/*rest'], (req, res) =>
  res.redirect(301, '/products')
);

publicRouter.get('/sitemap.xml', async (req, res) => {
  // Newest first, so the first product of each category is its latest change.
  const entries = await listSitemapEntries();
  const day = (timestamp) => timestamp?.slice(0, 10);
  const newest = day(entries[0]?.created_at);
  const categoryDates = new Map();
  for (const entry of entries) {
    if (!categoryDates.has(entry.category_slug)) categoryDates.set(entry.category_slug, day(entry.created_at));
  }

  // [path, last changed, photos]. Photos help the pages show up in Google Images.
  const pages = [
    ['/', newest],
    ['/products', newest],
    ...[...categoryDates].map(([slug, date]) => [`/category/${slug}`, date]),
    ...entries.map((entry) => [`/product/${entry.slug}`, day(entry.created_at), entry.image_urls ?? []]),
    ...INFO_PAGES.map(([path]) => [path]),
  ];
  const urls = pages
    .map(([path, lastmod, images = []]) => {
      const parts = [`<loc>${escapeHtml(config.siteUrl + path)}</loc>`];
      if (lastmod) parts.push(`<lastmod>${lastmod}</lastmod>`);
      for (const image of images.slice(0, 10)) {
        parts.push(`<image:image><image:loc>${escapeHtml(image)}</image:loc></image:image>`);
      }
      return `  <url>${parts.join('')}</url>`;
    })
    .join('\n');

  cacheBriefly(res);
  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`
    );
});

publicRouter.get('/robots.txt', (req, res) => {
  cacheBriefly(res);
  res
    .type('text/plain')
    .send(`User-agent: *\nDisallow: /admin\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
});
