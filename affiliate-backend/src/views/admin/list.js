// The list of all products with edit, publish/unpublish and delete buttons.

import { html } from '../../lib/html.js';
import { externalIcon, plusIcon, successIcon } from './icons.js';
import { adminLayout } from './layout.js';

const MESSAGES = {
  published: 'Product published.',
  unpublished: 'Product unpublished. Visitors can no longer see it.',
  deleted: 'Product deleted.',
  missing: 'That product no longer exists.',
};

const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const statusBadge = (published) =>
  html`<span class="badge ${published ? 'live' : 'draft'}">${published ? 'Published' : 'Draft'}</span>`;

const row = (product) => html`
  <tr>
    <td class="cell-product">
      <div class="product-summary">
        <img class="thumb" src="${product.image_urls[0]}" alt="" width="56" height="56" loading="lazy">
        <div>
          <a class="product-title" href="/admin/products/${product.id}/edit">${product.title}</a>
          <span class="sub">/product/${product.slug}</span>
        </div>
      </div>
    </td>
    <td class="cell-category">
      ${product.category}
      ${product.pinterest_board && html`<span class="sub">Board: ${product.pinterest_board}</span>`}
    </td>
    <td class="cell-status">${statusBadge(product.published)}</td>
    <td class="cell-date" data-label="Created">${formatDate(product.created_at)}</td>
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

export function listPage({ products, message }) {
  const notice = Object.hasOwn(MESSAGES, message) ? MESSAGES[message] : null;
  const liveCount = products.filter((product) => product.published).length;
  const draftCount = products.length - liveCount;

  return adminLayout({
    title: 'Products',
    current: 'page',
    body: html`
      <div class="page-head">
        <div>
          <h1>Products</h1>
          ${products.length > 0 && html`<p class="summary">${products.length} in total, ${liveCount} published, ${draftCount} ${draftCount === 1 ? 'draft' : 'drafts'}</p>`}
        </div>
        ${products.length > 0 && html`<a class="button primary" href="/admin/products/new">${plusIcon} Add product</a>`}
      </div>

      ${notice && html`<div class="notice" role="status">${successIcon}<p>${notice}</p></div>`}

      ${products.length === 0
        ? html`<div class="panel empty">
            <h2>No products yet</h2>
            <p>Add your first product. You can preview it before visitors see it.</p>
            <a class="button primary" href="/admin/products/new">${plusIcon} Add product</a>
          </div>`
        : html`<div class="panel table-panel">
            <table>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Category</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                  <th scope="col" class="cell-actions">Actions</th>
                </tr>
              </thead>
              <tbody>${products.map(row)}</tbody>
            </table>
          </div>`}`,
  });
}
