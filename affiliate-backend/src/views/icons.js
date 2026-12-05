// Small line icons for the public pages, drawn in the page so no icon font is needed.

import { html } from '../lib/html.js';

export const icon = {
  arrow: html`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4.5L15.5 10 11 14.5"/></svg>`,
  lock: html`<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="1.5"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/></svg>`,
  truck: html`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 5.5h9v8h-9zM11.5 8.5h3.2l2.8 2.8v2.2h-6"/><circle cx="6" cy="14.5" r="1.6"/><circle cx="14.5" cy="14.5" r="1.6"/></svg>`,
  tag: html`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3.5h6.5l7.5 7.5-6 6-7.5-7.5z"/><circle cx="7" cy="7.5" r="1.2"/></svg>`,
  pin: html`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.5c-3-3.4-5-6.3-5-8.7a5 5 0 0 1 10 0c0 2.4-2 5.3-5 8.7z"/><circle cx="10" cy="8.8" r="1.8"/></svg>`,
  heart: html`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16.5S3.5 12.6 3.5 8a3.3 3.3 0 0 1 6.5-1 3.3 3.3 0 0 1 6.5 1c0 4.6-6.5 8.5-6.5 8.5z"/></svg>`,
  notes: html`<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="3" width="12" height="14" rx="1.5"/><path d="M7 7h6M7 10h6M7 13h3.5"/></svg>`,
  link: html`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8.5 11.5a3.2 3.2 0 0 0 4.5 0l2.6-2.6a3.2 3.2 0 0 0-4.5-4.5l-1 1M11.5 8.5a3.2 3.2 0 0 0-4.5 0l-2.6 2.6a3.2 3.2 0 0 0 4.5 4.5l1-1"/></svg>`,
};
