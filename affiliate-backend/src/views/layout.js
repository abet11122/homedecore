// The frame around every public page: <head> with the SEO tags, the header
// with category links, and the footer. To use your own design, edit the HTML
// here and the styles in public/css/site.css.

import { config } from '../config.js';
import { html, toPage } from '../lib/html.js';

export const DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases. #ad';

export function layout({
  title,
  description,
  path,
  image,
  imageAlt,
  type = 'website',
  publishedAt,
  noindex = false,
  categories = [],
  activeCategory,
  body,
}) {
  const url = config.siteUrl + path;

  return toPage(html`
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  ${noindex
    ? html`<meta name="robots" content="noindex">`
    : html`<link rel="canonical" href="${url}">
  <meta property="og:url" content="${url}">`}

  <meta property="og:type" content="${type}">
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

  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/site.css">
  <!-- When AdSense approves your site, paste its <script> tag here. -->
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap">
      <a class="logo" href="/">${config.siteName}</a>
      ${categories.length > 0 && html`<nav aria-label="Categories">
        <ul>
          ${categories.map(
            (category) => html`<li><a href="/category/${category.slug}"${
              category.slug === activeCategory ? html` aria-current="page"` : ''
            }>${category.name}</a></li>`
          )}
        </ul>
      </nav>`}
    </div>
  </header>

  <main id="main" class="wrap">${body}</main>

  <footer class="site-footer">
    <div class="wrap">
      <p>${DISCLOSURE}</p>
      <p>&copy; ${new Date().getFullYear()} ${config.siteName}</p>
    </div>
  </footer>
</body>
</html>`);
}
