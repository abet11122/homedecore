// The frame around every public page: <head> with the SEO tags, the header
// with category links, and the footer. To use your own design, edit the HTML
// here and the styles in public/css/site.css.

import { config } from '../config.js';
import { html, toPage } from '../lib/html.js';

export const DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases. #ad';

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
}) {
  const url = config.siteUrl + path;

  return html`<title>${title}</title>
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
  <meta name="twitter:description" content="${description}">`;
}

export function layout({ categories = [], activeCategory, body, ...seo }) {
  return toPage(html`
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${seoTags(seo)}

  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@600;700&display=swap">
  <link rel="stylesheet" href="/css/site.css">
  <!-- When AdSense approves your site, paste its <script> tag here. -->
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap">
      <div class="masthead">
        <a class="brand" href="/">
          <span class="brand-mark" aria-hidden="true">${config.siteName.charAt(0)}</span>
          <span>
            <span class="logo">${config.siteName}</span>
            <span class="tagline">${config.siteTagline}</span>
          </span>
        </a>
        <a class="journal-link" href="${config.mainSiteUrl}/">Read the journal</a>
      </div>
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
      <nav aria-label="About this site">
        <ul>
          ${[
            ['about', 'About'],
            ['privacy-policy', 'Privacy policy'],
            ['disclosure', 'Affiliate disclosure'],
            ['contact', 'Contact'],
          ].map(([page, label]) => html`<li><a href="${config.mainSiteUrl}/${page}/">${label}</a></li>`)}
        </ul>
      </nav>
      <p>${DISCLOSURE}</p>
      <p>&copy; ${new Date().getFullYear()} ${config.siteName}</p>
    </div>
  </footer>
</body>
</html>`);
}
