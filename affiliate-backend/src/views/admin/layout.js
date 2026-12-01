// The frame around every admin page.

import { config } from '../../config.js';
import { html, toPage } from '../../lib/html.js';
import { externalIcon } from './icons.js';

// current: "page" when you are on the product list itself, "true" when you are
// on a page that belongs to it (add or edit).
export function adminLayout({ title, body, loggedIn = true, current = 'true' }) {
  return toPage(html`
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#1b1e27">
  <title>${title} | Admin</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/admin.css">
  <script src="/js/admin.js" defer></script>
</head>
<body>
  ${loggedIn && html`<header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="/admin">
        <span class="brand-name">${config.siteName}</span>
        <span class="brand-tag">Admin</span>
      </a>
      <nav class="topnav" aria-label="Admin">
        <a href="/admin" aria-current="${current}">Products</a>
        <a href="/" target="_blank" rel="noopener">View site ${externalIcon}</a>
      </nav>
      <form method="post" action="/admin/logout" class="logout">
        <button type="submit">Log out</button>
      </form>
    </div>
  </header>`}
  <main class="${loggedIn ? 'page' : 'auth'}">${body}</main>
</body>
</html>`);
}
