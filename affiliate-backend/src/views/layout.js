// The frame around every public page: <head> with the SEO tags, the header
// with the Products and category links, and the footer. To use your own
// design, edit the HTML here and the styles in public/css/site.css.

import { config } from '../config.js';
import { html, jsonForScript, toPage } from '../lib/html.js';

export const DISCLOSURE = 'As an Amazon Associate, I earn from qualifying purchases.';

// The site's information pages, linked from every footer.
export const INFO_PAGES = [
  ['/about', 'About'],
  ['/contact', 'Contact'],
  ['/disclosure', 'Affiliate disclosure'],
  ['/privacy-policy', 'Privacy policy'],
];

// Breadcrumb data for Google: [["Home", "/"], ["Products", "/products"], ...].
export const breadcrumbLd = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: config.siteUrl + path,
  })),
});

// Title, description and social-sharing tags for one page.
export function seoTags({
  title,
  description,
  path,
  image,
  imageAlt,
  type = 'website',
  publishedAt,
  noindex = false,
  prev,
  next,
  jsonLd,
}) {
  const url = config.siteUrl + path;

  return html`<title>${title}</title>
  <meta name="description" content="${description}">
  ${noindex
    ? html`<meta name="robots" content="noindex">`
    : html`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${url}">
  <meta property="og:url" content="${url}">`}
  ${prev && html`<link rel="prev" href="${config.siteUrl + prev}">`}
  ${next && html`<link rel="next" href="${config.siteUrl + next}">`}

  <meta property="og:type" content="${type}">
  <meta property="og:locale" content="en_US">
  <meta property="og:site_name" content="${config.siteName}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  ${image && html`<meta property="og:image" content="${image}">
  <meta property="og:image:alt" content="${imageAlt || title}">
  <meta name="twitter:image" content="${image}">`}
  ${publishedAt && html`<meta property="article:published_time" content="${publishedAt}">`}
  <meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  ${jsonLd && html`<script type="application/ld+json">${jsonForScript({
    '@context': 'https://schema.org',
    '@graph': [jsonLd].flat().map(({ '@context': _, ...item }) => item),
  })}</script>`}`;
}

// active: "products", a category slug, or a path such as "/about".
export function layout({ categories = [], active, body, ...seo }) {
  const current = (key) => (key === active ? html` aria-current="page"` : '');

  return toPage(html`
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${seoTags(seo)}

  <meta name="theme-color" content="#1f3a32">
  <meta name="google-site-verification" content="${config.googleSiteVerification}">
  <meta name="google-adsense-account" content="${config.adsenseAccount}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="sitemap" type="application/xml" href="/sitemap.xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&display=swap">
  <link rel="stylesheet" href="/css/site.css?v=${config.assetVersion}">
  ${config.showAds && html`<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.adsenseAccount}" crossorigin="anonymous"></script>`}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="announce">
    <p class="wrap"><span>Hand-picked home decor</span><span aria-hidden="true">&middot;</span><span>Honest pros &amp; cons</span><span class="announce-extra" aria-hidden="true">&middot;</span><span class="announce-extra">Today&rsquo;s prices on Amazon</span></p>
  </div>
  <header class="site-header">
    <div class="wrap header-row">
      <a class="brand" href="/">
        <span class="logo">${config.siteName}</span>
        <span class="tagline">${config.siteTagline}</span>
      </a>
      <a class="header-cta" href="/products">Shop all</a>
    </div>
    <nav class="shop-nav" aria-label="Shop">
      <ul class="wrap">
        <li><a href="/products"${current('products')}>All products</a></li>
        ${categories.map(
          (category) => html`<li><a href="/category/${category.slug}"${current(category.slug)}>${category.name}</a></li>`
        )}
      </ul>
    </nav>
  </header>

  <main id="main" class="wrap">${body}</main>

  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div class="footer-brand">
        <p class="footer-logo">${config.siteName}</p>
        <p>${config.siteDescription}</p>
      </div>
      ${categories.length > 0 && html`<nav aria-label="Categories">
        <p class="footer-heading">Shop</p>
        <ul>
          <li><a href="/products">All products</a></li>
          ${categories.map((category) => html`<li><a href="/category/${category.slug}">${category.name}</a></li>`)}
        </ul>
      </nav>`}
      <nav aria-label="About this site">
        <p class="footer-heading">About</p>
        <ul>
          ${INFO_PAGES.map(([path, label]) => html`<li><a href="${path}"${current(path)}>${label}</a></li>`)}
        </ul>
      </nav>
    </div>
    <div class="wrap footer-base">
      <p>${DISCLOSURE}</p>
      <p>&copy; ${new Date().getFullYear()} ${config.siteName}</p>
    </div>
  </footer>
</body>
</html>`);
}
