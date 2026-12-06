// Product cards and the product grid pages: Products and the category pages.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { breadcrumbLd, layout } from './layout.js';

export const card = (product, index, heading = 'h2') => html`
  <li class="card">
    <a href="/product/${product.slug}">
      <span class="card-image">
        <img src="${product.image_urls[0]}" alt="" width="480" height="600" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async">
      </span>
      <span class="card-text">
        <span class="card-category">${product.category}</span>
        <${heading} class="card-title">${product.title}</${heading}>
        <span class="card-summary">${product.short_description}</span>
        <span class="card-more">View product</span>
      </span>
    </a>
  </li>`;

// One or two products get wide side-by-side tiles instead of a mostly empty row.
export const productGrid = (products, heading = 'h2') =>
  html`<ul class="${products.length <= 2 ? 'grid grid-few' : 'grid'}">${products.map((product, index) => card(product, index, heading))}</ul>`;

// "All" plus one link per category; the current one is marked.
export const categoryFilter = (categories, active) =>
  categories.length > 0 &&
  html`<nav class="filter" aria-label="Filter by category">
    <a href="/products"${active === 'products' ? html` aria-current="page"` : ''}>All</a>
    ${categories.map(
      (category) => html`<a href="/category/${category.slug}"${
        category.slug === active ? html` aria-current="page"` : ''
      }>${category.name}</a>`
    )}
  </nav>`;

const countLabel = (count, hasMore) =>
  `${count}${hasMore ? '+' : ''} ${count === 1 && !hasMore ? 'product' : 'products'}`;

// The products on a page, as a list Google can read ("structured data").
const itemListLd = (heading, description, url, products) => ({
  '@type': 'CollectionPage',
  name: heading,
  description,
  url,
  isPartOf: { '@id': `${config.siteUrl}/#website` },
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${config.siteUrl}/product/${product.slug}`,
      name: product.title,
      image: product.image_urls[0],
    })),
  },
});

// crumbs: [["Home", "/"], ["Products", "/products"], ...]; the last one is this page.
export function listingPage({
  title,
  description,
  eyebrow,
  heading,
  intro,
  path,
  crumbs = [],
  products,
  page,
  hasNext,
  categories,
  active,
}) {
  const pageLink = (number) => (number === 1 ? path : `${path}?page=${number}`);

  const body = html`
    ${crumbs.length > 1 && html`<nav class="breadcrumbs listing-crumbs" aria-label="Breadcrumb">
      ${crumbs.slice(0, -1).map(([name, href]) => html`<a href="${href}">${name}</a> <span aria-hidden="true">/</span> `)}
      <span aria-current="page">${crumbs.at(-1)[0]}</span>
    </nav>`}

    <header class="page-heading">
      <div>
        ${eyebrow && html`<p class="eyebrow">${eyebrow}</p>`}
        <h1>${heading}</h1>
        ${intro && html`<p>${intro}</p>`}
      </div>
      ${products.length > 0 && html`<p class="result-count">${countLabel(products.length, hasNext)}${page > 1 ? ` · page ${page}` : ''}</p>`}
    </header>

    ${categoryFilter(categories, active)}

    ${products.length > 0
      ? productGrid(products)
      : html`<p class="empty">No products yet. Please check back soon.</p>`}

    ${(page > 1 || hasNext) && html`<nav class="pager" aria-label="Pages">
      ${page > 1 ? html`<a href="${pageLink(page - 1)}">&larr; Newer</a>` : html`<span></span>`}
      <span class="pager-current">Page ${page}</span>
      ${hasNext ? html`<a href="${pageLink(page + 1)}">Older &rarr;</a>` : html`<span></span>`}
    </nav>`}`;

  return layout({
    title: page > 1 ? `${title} (page ${page})` : title,
    description: page > 1 ? `${description} Page ${page}.` : description,
    path: pageLink(page),
    prev: page > 1 ? pageLink(page - 1) : undefined,
    next: hasNext ? pageLink(page + 1) : undefined,
    image: products[0]?.image_urls[0],
    categories,
    active,
    jsonLd: [
      crumbs.length > 1 && breadcrumbLd(crumbs),
      products.length > 0 && itemListLd(heading, description, config.siteUrl + pageLink(page), products),
    ].filter(Boolean),
    body,
  });
}
