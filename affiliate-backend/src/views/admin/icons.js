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
export const dashboardIcon = icon(
  html`<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="4" rx="1.5"/><rect x="13" y="10" width="7" height="10" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/>`
);
export const boxIcon = icon(
  html`<path d="M4 7.5L12 4l8 3.5v9L12 20l-8-3.5z"/><path d="M4 7.5L12 11l8-3.5M12 11v9"/>`
);
export const tagIcon = icon(
  html`<path d="M4 12.5V5a1 1 0 0 1 1-1h7.5L20 11.5 12.5 19z"/><circle cx="8.5" cy="8.5" r="1.25"/>`
);
export const pagesIcon = icon(
  html`<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4M10 12h5M10 15.5h5"/>`
);
export const logoutIcon = icon(html`<path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h9"/>`);
export const searchIcon = icon(html`<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>`);
export const starIcon = icon(html`<path d="M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z"/>`);
