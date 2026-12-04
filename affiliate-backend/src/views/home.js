// The homepage: a short introduction, featured products, the categories and
// the latest products. Everything comes from your product database.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { layout } from './layout.js';
import { productGrid } from './listing.js';

export function homePage({ featured, latest, categories }) {
  const body = html`
    <section class="hero">
      <h1>${config.siteTagline}</h1>
      <p>${config.siteDescription}</p>
      <a class="hero-button" href="/products">Browse all products</a>
    </section>

    ${featured.length > 0 && html`<section class="home-section">
      <h2>Featured picks</h2>
      ${productGrid(featured, 'h3')}
    </section>`}

    ${categories.length > 0 && html`<section class="home-section">
      <h2>Shop by category</h2>
      <ul class="category-list">
        ${categories.map((category) => html`<li><a href="/category/${category.slug}">${category.name}</a></li>`)}
      </ul>
    </section>`}

    <section class="home-section">
      <div class="section-head">
        <h2>Latest products</h2>
        ${latest.length > 0 && html`<a href="/products">See all products</a>`}
      </div>
      ${latest.length > 0
        ? productGrid(latest, 'h3')
        : html`<p class="empty">No products yet. Please check back soon.</p>`}
    </section>`;

  return layout({
    title: `${config.siteName}: ${config.siteTagline}`,
    description: config.siteDescription,
    path: '/',
    image: (featured[0] ?? latest[0])?.image_urls[0],
    categories,
    active: 'home',
    jsonLd: [
      { '@type': 'WebSite', name: config.siteName, url: `${config.siteUrl}/`, description: config.siteDescription },
      { '@type': 'Organization', name: config.siteName, url: `${config.siteUrl}/`, logo: `${config.siteUrl}/favicon.svg` },
    ],
    body,
  });
}
