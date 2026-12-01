// The frame around every admin page.

import { html, toPage } from '../../lib/html.js';

export function adminLayout({ title, body, loggedIn = true }) {
  return toPage(html`
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${title} | Admin</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/admin.css">
  <script src="/js/admin.js" defer></script>
</head>
<body>
  ${loggedIn && html`<header class="topbar">
    <a href="/admin"><strong>Admin</strong></a>
    <a href="/" target="_blank" rel="noopener">View site</a>
    <form method="post" action="/admin/logout">
      <button type="submit" class="link">Log out</button>
    </form>
  </header>`}
  <main>${body}</main>
</body>
</html>`);
}
