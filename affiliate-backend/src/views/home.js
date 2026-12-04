// The homepage: a short introduction, featured products, the categories and
// the latest products. Everything comes from your product database.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { layout } from './layout.js';
import { productGrid } from './listing.js';

export function homePage({ featured, latest, categories }) {
  const shown = [...featured, ...latest];
  const spotlight = shown[0];
  // A photo for each category tile: its newest product shown on this page.
  const photoFor = (category) => shown.find((product) => product.category_slug === category.slug)?.image_urls[0];

  const body = html`
    <section class="${spotlight ? 'hero has-spotlight' : 'hero'}">
      <div class="hero-copy">
        <h1>${config.siteTagline}</h1>
        <p>${config.siteDescription}</p>
        <div class="hero-actions">
          <a class="hero-button" href="/products">Browse all products</a>
          ${categories[0] && html`<a class="hero-link" href="/category/${categories[0].slug}">Shop ${categories[0].name} <span aria-hidden="true">&rarr;</span></a>`}
        </div>
        <ul class="hero-points">
          <li>Pros and cons for every pick</li>
          <li>Key details at a glance</li>
          <li>Today&rsquo;s price on Amazon</li>
        </ul>
      </div>
      ${spotlight && html`<a class="spotlight" href="/product/${spotlight.slug}">
        <img src="${spotlight.image_urls[0]}" alt="" width="560" height="700" fetchpriority="high" decoding="async">
        <span class="spotlight-label">
          <span class="spotlight-category">${featured.length > 0 ? 'Featured pick' : 'Newest pick'} &middot; ${spotlight.category}</span>
          <span class="spotlight-title">${spotlight.title}</span>
          <span class="spotlight-more">See the review <span aria-hidden="true">&rarr;</span></span>
        </span>
      </a>`}
    </section>

    ${featured.length > 0 && html`<section class="home-section">
      <div class="section-head">
        <h2>Featured picks</h2>
        <a href="/products">See all products <span aria-hidden="true">&rarr;</span></a>
      </div>
      ${productGrid(featured, 'h3')}
    </section>`}

    ${categories.length > 0 && html`<section class="home-section">
      <div class="section-head">
        <h2>Shop by category</h2>
      </div>
      <ul class="category-tiles">
        ${categories.map((category) => {
          const photo = photoFor(category);
          return html`<li><a class="${photo ? 'category-tile' : 'category-tile no-photo'}" href="/category/${category.slug}">
            ${photo && html`<img src="${photo}" alt="" width="400" height="300" loading="lazy" decoding="async">`}
            <span class="category-name">${category.name} <span aria-hidden="true">&rarr;</span></span>
          </a></li>`;
        })}
      </ul>
    </section>`}

    <section class="home-section">
      <div class="section-head">
        <h2>Latest products</h2>
        ${latest.length > 0 && !featured.length && html`<a href="/products">See all products <span aria-hidden="true">&rarr;</span></a>`}
      </div>
      ${latest.length > 0
        ? productGrid(latest, 'h3')
        : html`<p class="empty">${featured.length > 0 ? 'More products are on the way.' : 'No products yet. Please check back soon.'}</p>`}
    </section>`;

  return layout({
    title: `${config.siteName}: ${config.siteTagline}`,
    description: config.siteDescription,
    path: '/',
    image: spotlight?.image_urls[0],
    categories,
    active: 'home',
    jsonLd: [
      { '@type': 'WebSite', name: config.siteName, url: `${config.siteUrl}/`, description: config.siteDescription },
      { '@type': 'Organization', name: config.siteName, url: `${config.siteUrl}/`, logo: `${config.siteUrl}/favicon.svg` },
    ],
    body,
  });
}
