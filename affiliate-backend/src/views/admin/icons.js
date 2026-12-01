// Small line icons drawn as SVG, so no icon library is needed.

import { html } from '../../lib/html.js';

const icon = (shapes) =>
  html`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${shapes}</svg>`;

export const plusIcon = icon(html`<path d="M12 5v14M5 12h14"/>`);
export const backIcon = icon(html`<path d="M19 12H5M11 6l-6 6 6 6"/>`);
export const externalIcon = icon(
  html`<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>`
);
export const successIcon = icon(html`<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/>`);
export const errorIcon = icon(html`<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>`);
