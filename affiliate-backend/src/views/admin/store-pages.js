// "Categories" and "Site pages" in the admin menu.

import { config } from '../../config.js';
import { html } from '../../lib/html.js';
import { externalIcon, plusIcon } from './icons.js';
import { adminLayout } from './layout.js';

const viewLink = (href, label = 'View') =>
  html`<a class="button" href="${href}" target="_blank" rel="noopener">${label} ${externalIcon}</a>`;

export function categoriesPage({ products }) {
  const groups = new Map();
  for (const product of products) {
    const group = groups.get(product.category_slug) ?? { name: product.category, slug: product.category_slug, total: 0, live: 0 };
    group.total += 1;
    if (product.published) group.live += 1;
    groups.set(product.category_slug, group);
  }
  const categories = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));

  return adminLayout({
    title: 'Categories',
    section: 'categories',
    body: html`
      <div class="page-head">
        <div>
          <h1>Categories</h1>
          <p class="summary">A category is created when you type it on a product. It appears on the store once it has a published product.</p>
        </div>
      </div>
      ${categories.length === 0
        ? html`<div class="panel empty"><h2>No categories yet</h2><p>Add a product and type its category.</p>
            <a class="button primary" href="/admin/products/new">${plusIcon} Add product</a></div>`
        : html`<div class="panel table-panel">
            <table class="simple-table">
              <thead><tr><th scope="col">Category</th><th scope="col">Products</th><th scope="col">Published</th><th scope="col" class="cell-actions">Actions</th></tr></thead>
              <tbody>
                ${categories.map((category) => html`<tr>
                  <td><strong>${category.name}</strong><span class="sub">/category/${category.slug}</span></td>
                  <td data-label="Products">${category.total}</td>
                  <td data-label="Published">${category.live}</td>
                  <td class="cell-actions"><div class="row-actions">
                    <a class="button" href="/admin/products?q=${encodeURIComponent(category.name)}">Products</a>
                    <a class="button" href="/admin/products/new?category=${encodeURIComponent(category.name)}">${plusIcon} Add</a>
                    ${category.live > 0 ? viewLink(`/category/${category.slug}`) : html`<span class="muted-note">Not on the store yet</span>`}
                  </div></td>
                </tr>`)}
              </tbody>
            </table>
          </div>`}`,
  });
}

const SITE_PAGES = [
  ['Homepage', '/', 'Featured picks, categories and latest products.'],
  ['All products', '/products', 'Every published product with a category filter.'],
  ['About', '/about', 'What the store is and how products are chosen.'],
  ['Contact', '/contact', `Shows ${config.contactEmail}.`],
  ['Affiliate disclosure', '/disclosure', 'The Amazon Associates statement.'],
  ['Privacy policy', '/privacy-policy', 'Update it before adding ads or analytics.'],
];

const FILES = [
  ['Sitemap', '/sitemap.xml', 'Submit this address in Google Search Console.'],
  ['robots.txt', '/robots.txt', 'Tells search engines to skip the admin.'],
  ['ads.txt', '/ads.txt', 'Your AdSense publisher line.'],
];

const pageRows = (rows) => html`${rows.map(([name, path, note]) => html`<tr>
  <td><strong>${name}</strong><span class="sub">${path}</span></td>
  <td class="cell-note">${note}</td>
  <td class="cell-actions"><div class="row-actions">${viewLink(path)}</div></td>
</tr>`)}`;

export function sitePagesPage() {
  return adminLayout({
    title: 'Site pages',
    section: 'pages',
    body: html`
      <div class="page-head">
        <div>
          <h1>Site pages</h1>
          <p class="summary">Every page of your store, at ${config.siteUrl}. Product and category pages are created automatically.</p>
        </div>
      </div>
      <div class="panel table-panel">
        <table class="simple-table">
          <thead><tr><th scope="col">Page</th><th scope="col">What it shows</th><th scope="col" class="cell-actions">Open</th></tr></thead>
          <tbody>${pageRows(SITE_PAGES)}</tbody>
        </table>
      </div>
      <h2 class="section-title">Files for search engines</h2>
      <div class="panel table-panel">
        <table class="simple-table">
          <thead><tr><th scope="col">File</th><th scope="col">What it does</th><th scope="col" class="cell-actions">Open</th></tr></thead>
          <tbody>${pageRows(FILES)}</tbody>
        </table>
      </div>
      <p class="hint page-note">To change the wording of About, Contact, Disclosure or Privacy, edit <code>src/views/pages.js</code>.</p>`,
  });
}
