// The list of all products with edit, publish/unpublish and delete buttons.

import { html } from '../../lib/html.js';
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

const row = (product) => html`
  <tr>
    <td><img class="thumb" src="${product.image_urls[0]}" alt=""></td>
    <td>
      <a href="/admin/products/${product.id}/edit"><strong>${product.title}</strong></a>
      <div class="muted">/product/${product.slug}</div>
    </td>
    <td data-label="Category">${product.category}</td>
    <td data-label="Pinterest board">${product.pinterest_board || '-'}</td>
    <td data-label="Created">${formatDate(product.created_at)}</td>
    <td>
      <span class="badge ${product.published ? 'live' : 'draft'}">${product.published ? 'Published' : 'Draft'}</span>
    </td>
    <td>
      <div class="actions">
        <a class="button" href="/admin/products/${product.id}/edit">Edit</a>
        ${product.published
          ? html`<a class="button" href="/product/${product.slug}" target="_blank" rel="noopener">View</a>`
          : html`<a class="button" href="/admin/products/${product.id}/preview">Preview</a>`}
        <form method="post" action="/admin/products/${product.id}/publish">
          <input type="hidden" name="published" value="${product.published ? 'false' : 'true'}">
          <button type="submit">${product.published ? 'Unpublish' : 'Publish'}</button>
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

  return adminLayout({
    title: 'Products',
    body: html`
      <div class="heading">
        <div>
          <h1>Products</h1>
          <p class="muted">${products.length} in total, ${liveCount} published</p>
        </div>
        <a class="button primary" href="/admin/products/new">Add product</a>
      </div>

      ${notice && html`<p class="notice" role="status">${notice}</p>`}

      ${products.length === 0
        ? html`<p>No products yet. Click <strong>Add product</strong> to create your first one.</p>`
        : html`<div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th><span class="hidden">Image</span></th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Pinterest board</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>${products.map(row)}</tbody>
            </table>
          </div>`}`,
  });
}
