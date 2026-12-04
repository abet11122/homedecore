// The frame around every admin page: a sidebar menu on wide screens and a
// top bar with the same links on phones.

import { config } from '../../config.js';
import { html, toPage } from '../../lib/html.js';
import {
  boxIcon,
  dashboardIcon,
  externalIcon,
  logoutIcon,
  pagesIcon,
  plusIcon,
  tagIcon,
} from './icons.js';

const MENU = [
  ['dashboard', '/admin', 'Dashboard', dashboardIcon],
  ['products', '/admin/products', 'Products', boxIcon],
  ['new', '/admin/products/new', 'Add product', plusIcon],
  ['categories', '/admin/categories', 'Categories', tagIcon],
  ['pages', '/admin/pages', 'Site pages', pagesIcon],
];

// section: which menu item is open ("dashboard", "products", ...).
// exact: true when you are on that item's own address, false on a page inside it.
export function adminLayout({ title, body, loggedIn = true, section, exact = true }) {
  const head = html`<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#1b1e27">
  <title>${title} | Admin</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/admin.css?v=${config.assetVersion}">
  <script src="/js/admin.js?v=${config.assetVersion}" defer></script>
</head>`;

  if (!loggedIn) {
    return toPage(html`<html lang="en">${head}<body><main class="auth">${body}</main></body></html>`);
  }

  return toPage(html`
<html lang="en">
${head}
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="app">
    <aside class="sidebar">
      <a class="brand" href="/admin">
        <span class="brand-mark" aria-hidden="true">${config.siteName.charAt(0)}</span>
        <span class="brand-text">
          <span class="brand-name">${config.siteName}</span>
          <span class="brand-tag">Store admin</span>
        </span>
      </a>
      <nav class="menu" aria-label="Admin">
        ${MENU.map(
          ([key, href, label, icon]) => html`<a href="${href}"${
            key === section ? html` aria-current="${exact ? 'page' : 'true'}"` : ''
          }>${icon}<span>${label}</span></a>`
        )}
      </nav>
      <div class="sidebar-foot">
        <a href="/" target="_blank" rel="noopener">${externalIcon}<span>View store</span></a>
        <form method="post" action="/admin/logout">
          <button type="submit">${logoutIcon}<span>Log out</span></button>
        </form>
      </div>
    </aside>
    <main id="main" class="page">${body}</main>
  </div>
</body>
</html>`);
}
