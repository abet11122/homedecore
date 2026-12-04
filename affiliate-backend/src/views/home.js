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
          <a class="hero-button" href="/products">Shop the collection</a>
          ${categories[0] && html`<a class="hero-link" href="/category/${categories[0].slug}">${categories[0].name}</a>`}
        </div>
      </div>
      ${spotlight && html`<a class="spotlight" href="/product/${spotlight.slug}">
        <img src="${spotlight.image_urls[0]}" alt="" width="720" height="900" fetchpriority="high" decoding="async">
        <span class="spotlight-label">
          <span class="spotlight-category">${spotlight.category}</span>
          <span class="spotlight-title">${spotlight.title}</span>
        </span>
      </a>`}
    </section>

    <ul class="promise">
      <li><strong>Chosen with care</strong><span>Every piece is picked for real homes.</span></li>
      <li><strong>Honest notes</strong><span>Pros, cons and key details for each one.</span></li>
      <li><strong>Price on Amazon</strong><span>Always today&rsquo;s price, straight from Amazon.</span></li>
    </ul>

    ${featured.length > 0 && html`<section class="home-section">
      <div class="section-head">
        <h2>Featured picks</h2>
        <a href="/products">View all</a>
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
            <span class="category-name">${category.name}<span class="category-cta">Shop now</span></span>
          </a></li>`;
        })}
      </ul>
    </section>`}

    <section class="home-section">
      <div class="section-head">
        <h2>Latest products</h2>
        ${latest.length > 0 && !featured.length && html`<a href="/products">View all</a>`}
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
