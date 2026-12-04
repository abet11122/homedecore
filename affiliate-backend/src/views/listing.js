// Product cards and the product grid pages: Products and the category pages.

import { html } from '../lib/html.js';
import { layout } from './layout.js';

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
        <span class="card-more">See details <span aria-hidden="true">&rarr;</span></span>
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

export function listingPage({
  title,
  description,
  heading,
  intro,
  path,
  products,
  page,
  hasNext,
  categories,
  active,
  jsonLd,
}) {
  const pageLink = (number) => (number === 1 ? path : `${path}?page=${number}`);

  const body = html`
    <header class="page-heading">
      <div>
        <h1>${heading}</h1>
        ${intro && html`<p>${intro}</p>`}
      </div>
      ${products.length > 0 && html`<p class="result-count">${countLabel(products.length, hasNext)}</p>`}
    </header>

    ${categoryFilter(categories, active)}

    ${products.length > 0
      ? productGrid(products)
      : html`<p class="empty">No products yet. Please check back soon.</p>`}

    ${(page > 1 || hasNext) && html`<nav class="pager" aria-label="Pages">
      ${page > 1 ? html`<a href="${pageLink(page - 1)}">&larr; Newer</a>` : html`<span></span>`}
      ${hasNext && html`<a href="${pageLink(page + 1)}">Older &rarr;</a>`}
    </nav>`}`;

  return layout({
    title: page > 1 ? `${title} (page ${page})` : title,
    description,
    path: pageLink(page),
    image: products[0]?.image_urls[0],
    categories,
    active,
    jsonLd,
    body,
  });
}
