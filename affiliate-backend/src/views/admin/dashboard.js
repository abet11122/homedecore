// The dashboard: store numbers, what needs attention, latest products and
// quick links.

import { html } from '../../lib/html.js';
import { externalIcon, plusIcon } from './icons.js';
import { adminLayout } from './layout.js';
import { formatDate, productIssues, statusBadge, thumb } from './list.js';

const stat = (label, value, href) => html`<a class="stat" href="${href}">
  <span class="stat-value">${value}</span>
  <span class="stat-label">${label}</span>
</a>`;

export function dashboardPage({ products }) {
  const published = products.filter((product) => product.published);
  const needsWork = products.filter((product) => productIssues(product).length > 0);
  const categories = new Set(products.map((product) => product.category_slug));

  return adminLayout({
    title: 'Dashboard',
    section: 'dashboard',
    body: html`
      <div class="page-head">
        <div>
          <h1>Dashboard</h1>
          <p class="summary">An overview of your store.</p>
        </div>
        <a class="button primary" href="/admin/products/new">${plusIcon} Add product</a>
      </div>

      <div class="stats">
        ${stat('Products', products.length, '/admin/products')}
        ${stat('Published', published.length, '/admin/products?status=published')}
        ${stat('Drafts', products.length - published.length, '/admin/products?status=draft')}
        ${stat('Featured', products.filter((product) => product.featured).length, '/admin/products?status=featured')}
        ${stat('Categories', categories.size, '/admin/categories')}
      </div>

      <div class="dashboard-grid">
        <section class="panel">
          <div class="panel-head">
            <h2>Needs attention</h2>
            ${needsWork.length > 0 && html`<a href="/admin/products?status=attention">See all</a>`}
          </div>
          ${needsWork.length === 0
            ? html`<p class="panel-empty">${products.length === 0 ? 'Add a product to get started.' : 'Every product has photos, key details and pros or cons.'}</p>`
            : html`<ul class="item-list">
                ${needsWork.slice(0, 6).map((product) => html`<li>
                  ${thumb(product)}
                  <div>
                    <a class="product-title" href="/admin/products/${product.id}/edit">${product.title}</a>
                    <span class="issues">${productIssues(product).join(' · ')}</span>
                  </div>
                </li>`)}
              </ul>`}
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2>Latest products</h2>
            ${products.length > 0 && html`<a href="/admin/products">All products</a>`}
          </div>
          ${products.length === 0
            ? html`<p class="panel-empty">No products yet.</p>`
            : html`<ul class="item-list">
                ${products.slice(0, 6).map((product) => html`<li>
                  ${thumb(product)}
                  <div>
                    <a class="product-title" href="/admin/products/${product.id}/edit">${product.title}</a>
                    <span class="sub">${product.category} · ${formatDate(product.created_at)}</span>
                  </div>
                  ${statusBadge(product.published)}
                </li>`)}
              </ul>`}
        </section>
      </div>

      <section class="panel quick-links">
        <h2>Quick links</h2>
        <div class="link-row">
          <a class="button" href="/" target="_blank" rel="noopener">Homepage ${externalIcon}</a>
          <a class="button" href="/products" target="_blank" rel="noopener">All products page ${externalIcon}</a>
          <a class="button" href="/admin/categories">Categories</a>
          <a class="button" href="/admin/pages">Site pages</a>
        </div>
      </section>`,
  });
}
