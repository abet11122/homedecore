// The password screen.

import { html } from '../../lib/html.js';
import { adminLayout } from './layout.js';

export function loginPage({ error } = {}) {
  return adminLayout({
    title: 'Log in',
    loggedIn: false,
    body: html`<div class="login">
      <h1>Admin log in</h1>
      ${error && html`<p class="notice error" role="alert">${error}</p>`}
      <form method="post" action="/admin/login">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
        <button type="submit" class="primary">Log in</button>
      </form>
    </div>`,
  });
}
