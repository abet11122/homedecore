// The product list: search, filter tabs, and edit / publish / delete buttons.

import { html } from '../../lib/html.js';
import { externalIcon, plusIcon, searchIcon, starIcon, successIcon } from './icons.js';
import { adminLayout } from './layout.js';

const MESSAGES = {
  published: 'Product published.',
  unpublished: 'Product unpublished. Visitors can no longer see it.',
  deleted: 'Product deleted.',
  missing: 'That product no longer exists.',
};

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const statusBadge = (published) =>
  html`<span class="badge ${published ? 'live' : 'draft'}">${published ? 'Published' : 'Draft'}</span>`;

// Things that would make a product page better. Empty when nothing is missing.
// Google (and AdSense reviewers) look for real, original writing on each page.
export const MIN_REVIEW_WORDS = 150;
const wordCount = (text) => (text ?? '').split(/\s+/).filter(Boolean).length;

export function productIssues(product) {
  const issues = [];
  if (!product.custom_html && wordCount(product.full_description) < MIN_REVIEW_WORDS) {
    issues.push(`Write a longer review (${MIN_REVIEW_WORDS}+ words)`);
  }
  if (product.image_urls.length < 2) issues.push('Add more photos');
  if ((product.specs ?? []).length === 0) issues.push('Add key details');
  if (product.pros.length === 0 && product.cons.length === 0) issues.push('Add pros and cons');
  return issues;
}

export const thumb = (product) =>
  html`<img class="thumb" src="${product.image_urls[0]}" alt="" width="48" height="48" loading="lazy">`;

const TABS = [
  ['all', 'All', () => true],
  ['published', 'Published', (product) => product.published],
  ['draft', 'Drafts', (product) => !product.published],
  ['featured', 'Featured', (product) => product.featured],
  ['attention', 'Needs attention', (product) => productIssues(product).length > 0],
];

const row = (product) => {
  const issues = productIssues(product);
  return html`
  <tr>
    <td class="cell-product">
      <div class="product-summary">
        ${thumb(product)}
        <div>
          <a class="product-title" href="/admin/products/${product.id}/edit">${product.title}</a>
          ${product.featured && html`<span class="featured-mark" title="Featured on the homepage">${starIcon}<span class="hidden">Featured</span></span>`}
          ${issues.length > 0 && html`<span class="issues">${issues.join(' · ')}</span>`}
        </div>
      </div>
    </td>
    <td class="cell-category">
      ${product.category}
      ${product.pinterest_board && html`<span class="sub">Board: ${product.pinterest_board}</span>`}
    </td>
    <td class="cell-status">${statusBadge(product.published)}</td>
    <td class="cell-date" data-label="Added">${formatDate(product.created_at)}</td>
    <td class="cell-actions">
      <div class="row-actions">
        <a class="button" href="/admin/products/${product.id}/edit">Edit</a>
        ${product.published
          ? html`<a class="button view" href="/product/${product.slug}" target="_blank" rel="noopener">View ${externalIcon}</a>`
          : html`<a class="button view" href="/admin/products/${product.id}/preview">Preview</a>`}
        <form method="post" action="/admin/products/${product.id}/publish">
          <input type="hidden" name="published" value="${product.published ? 'false' : 'true'}">
          <button type="submit" class="${product.published ? 'toggle' : 'toggle accent'}">${product.published ? 'Unpublish' : 'Publish'}</button>
        </form>
        <form method="post" action="/admin/products/${product.id}/delete"
              data-confirm="Delete &quot;${product.title}&quot; for good? This cannot be undone.">
          <button type="submit" class="danger">Delete</button>
        </form>
      </div>
    </td>
  </tr>`;
};

export function listPage({ products, message, status = 'all', search = '' }) {
  const notice = Object.hasOwn(MESSAGES, message) ? MESSAGES[message] : null;
  const tab = TABS.find(([key]) => key === status) ?? TABS[0];
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (product) =>
    words.every((word) => `${product.title} ${product.category} ${product.slug}`.toLowerCase().includes(word));
  const shown = products.filter(tab[2]).filter(matches);
  const link = (key) => {
    const query = new URLSearchParams({ ...(key !== 'all' && { status: key }), ...(search && { q: search }) });
    return `/admin/products${query.size ? `?${query}` : ''}`;
  };

  return adminLayout({
    title: 'Products',
    section: 'products',
    body: html`
      <div class="page-head">
        <div>
          <h1>Products</h1>
          <p class="summary">${products.length} in total</p>
        </div>
        <a class="button primary" href="/admin/products/new">${plusIcon} Add product</a>
      </div>

      ${notice && html`<div class="notice" role="status">${successIcon}<p>${notice}</p></div>`}

      ${products.length === 0
        ? html`<div class="panel empty">
            <h2>No products yet</h2>
            <p>Add your first product. You can preview it before visitors see it.</p>
            <a class="button primary" href="/admin/products/new">${plusIcon} Add product</a>
          </div>`
        : html`<div class="panel table-panel">
            <div class="toolbar">
              <nav class="tabs" aria-label="Filter products">
                ${TABS.map(([key, label, test]) => html`<a href="${link(key)}"${
                  key === tab[0] ? html` aria-current="page"` : ''
                }>${label} <span class="count">${products.filter(test).length}</span></a>`)}
              </nav>
              <form class="search" method="get" action="/admin/products" role="search">
                ${tab[0] !== 'all' && html`<input type="hidden" name="status" value="${tab[0]}">`}
                <label class="hidden" for="q">Search products</label>
                ${searchIcon}
                <input id="q" name="q" type="search" value="${search}" placeholder="Search products">
              </form>
            </div>
            ${shown.length === 0
              ? html`<div class="empty"><p>No products match. <a href="/admin/products">Show all products</a></p></div>`
              : html`<table>
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Category</th>
                      <th scope="col">Status</th>
                      <th scope="col">Added</th>
                      <th scope="col" class="cell-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>${shown.map(row)}</tbody>
                </table>`}
          </div>`}`,
  });
}
