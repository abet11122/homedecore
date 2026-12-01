// The password screen.

import { config } from '../../config.js';
import { html } from '../../lib/html.js';
import { errorIcon } from './icons.js';
import { adminLayout } from './layout.js';

export function loginPage({ error } = {}) {
  return adminLayout({
    title: 'Log in',
    loggedIn: false,
    body: html`<div class="login panel">
      <h1>Admin log in</h1>
      <p class="summary">Manage the products on ${config.siteName}.</p>
      ${error && html`<div class="notice error" role="alert">${errorIcon}<p>${error}</p></div>`}
      <form method="post" action="/admin/login">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required autofocus
          ${error && html`aria-invalid="true"`}>
        <button type="submit" class="primary" data-busy-label="Logging in...">Log in</button>
      </form>
    </div>
    <a class="auth-back" href="/">Back to website</a>`,
  });
}
