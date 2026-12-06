// The homepage: a full-width photo, the approach, an edit of featured pieces,
// the categories and the newest products. Everything comes from your database.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { icon } from './icons.js';
import { layout } from './layout.js';
import { productGrid } from './listing.js';

// Two-digit numbers for the editorial labels: 01, 02, 03.
const number = (index) => String(index + 1).padStart(2, '0');

export function homePage({ featured, latest, categories }) {
  const shown = [...featured, ...latest];
  const spotlight = shown[0];
  // A photo for each category tile: the newest product in that category.
  const photoFor = (category) =>
    category.image ?? shown.find((product) => product.category_slug === category.slug)?.image_urls[0];

  // "The edit": your featured picks, or the newest pieces when none are ticked.
  const edit = (featured.length > 0 ? featured : latest).slice(0, 4);
  const [lead, ...rest] = edit;
  const editSlugs = new Set(edit.map((product) => product.slug));
  const arrivals = latest.filter((product) => !editSlugs.has(product.slug)).slice(0, 8);

  const body = html`
    <section class="${spotlight ? 'hero hero-full' : 'hero hero-plain'}">
      ${spotlight && html`<img class="hero-photo" src="${spotlight.image_urls[0]}" alt="" width="1600" height="1000" fetchpriority="high" decoding="async">`}
      <div class="wrap hero-inner">
        <div class="hero-copy">
          <p class="eyebrow">${config.siteName} &middot; Curated home decor</p>
          <h1>${config.siteTagline}</h1>
          <p class="hero-text">${config.siteDescription}</p>
          <div class="hero-actions">
            <a class="hero-button" href="/products">Explore the collection</a>
            ${categories[0] && html`<a class="hero-link" href="/category/${categories[0].slug}">Shop ${categories[0].name}</a>`}
          </div>
        </div>
        ${spotlight && html`<a class="hero-feature" href="/product/${spotlight.slug}">
          <span class="hero-feature-label">In the spotlight</span>
          <span class="hero-feature-title">${spotlight.title}</span>
          <span class="hero-feature-more">View the piece ${icon.arrow}</span>
        </a>`}
      </div>
    </section>

    <section class="approach">
      <p class="eyebrow">Our approach</p>
      <p class="approach-quote">Fewer, better things. Each piece is chosen for how it looks, how it lasts and how it feels to live with.</p>
      <ol class="promise">
        <li><span class="promise-number">01</span><strong>Chosen with care</strong><span>Every piece is picked for real homes, not for a catalogue.</span></li>
        <li><span class="promise-number">02</span><strong>Honest notes</strong><span>Pros, cons and key details, so you know before you buy.</span></li>
        <li><span class="promise-number">03</span><strong>Today&rsquo;s price</strong><span>Always the current price and delivery, straight from Amazon.</span></li>
      </ol>
    </section>

    ${lead && html`<section class="home-section the-edit">
      <div class="section-head">
        <div>
          <p class="eyebrow">${featured.length > 0 ? 'Featured' : 'Just in'}</p>
          <h2>The edit</h2>
        </div>
        <a href="/products">View all pieces</a>
      </div>
      <div class="${rest.length > 0 ? 'edit-layout' : 'edit-layout edit-single'}">
        <a class="edit-lead" href="/product/${lead.slug}">
          <span class="edit-lead-image"><img src="${lead.image_urls[0]}" alt="" width="800" height="1000" loading="lazy" decoding="async"></span>
          <span class="edit-lead-text">
            <span class="edit-number">01</span>
            <span class="card-category">${lead.category}</span>
            <h3>${lead.title}</h3>
            <span class="edit-lead-summary">${lead.short_description}</span>
            <span class="edit-lead-more">Discover ${icon.arrow}</span>
          </span>
        </a>
        ${rest.length > 0 && html`<ul class="edit-list">
          ${rest.map((product, index) => html`<li><a href="/product/${product.slug}">
            <span class="edit-thumb"><img src="${product.image_urls[0]}" alt="" width="240" height="300" loading="lazy" decoding="async"></span>
            <span class="edit-text">
              <span class="edit-number">${number(index + 1)}</span>
              <span class="card-category">${product.category}</span>
              <h3>${product.title}</h3>
              <span class="edit-more">Discover ${icon.arrow}</span>
            </span>
          </a></li>`)}
        </ul>`}
      </div>
    </section>`}

    ${categories.length > 0 && html`<section class="home-section">
      <div class="section-head">
        <div>
          <p class="eyebrow">Rooms</p>
          <h2>Shop by category</h2>
        </div>
      </div>
      <ul class="category-tiles">
        ${categories.map((category) => {
          const photo = photoFor(category);
          return html`<li><a class="${photo ? 'category-tile' : 'category-tile no-photo'}" href="/category/${category.slug}">
            ${photo && html`<img src="${photo}" alt="" width="600" height="750" loading="lazy" decoding="async">`}
            <span class="category-name">${category.name}<span class="category-cta">Explore ${icon.arrow}</span></span>
          </a></li>`;
        })}
      </ul>
    </section>`}

    <section class="home-section">
      <div class="section-head">
        <div>
          <p class="eyebrow">New arrivals</p>
          <h2>Latest pieces</h2>
        </div>
        ${arrivals.length > 0 && html`<a href="/products">View all</a>`}
      </div>
      ${arrivals.length > 0
        ? productGrid(arrivals, 'h3')
        : html`<p class="empty">${shown.length > 0 ? 'New pieces are on the way.' : 'No products yet. Please check back soon.'}</p>`}
    </section>

    <section class="closing">
      <p class="eyebrow">The collection</p>
      <h2>Find the piece that finishes the room.</h2>
      <a class="hero-button" href="/products">Browse every piece</a>
    </section>`;

  return layout({
    title: `${config.siteName}: ${config.siteTagline}`,
    description: config.siteDescription,
    path: '/',
    image: spotlight?.image_urls[0],
    imageAlt: spotlight?.title,
    categories,
    active: 'home',
    jsonLd: [
      {
        '@type': 'WebSite',
        '@id': `${config.siteUrl}/#website`,
        name: config.siteName,
        url: `${config.siteUrl}/`,
        description: config.siteDescription,
        inLanguage: 'en',
        publisher: { '@id': `${config.siteUrl}/#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${config.siteUrl}/#organization`,
        name: config.siteName,
        url: `${config.siteUrl}/`,
        logo: `${config.siteUrl}/favicon.svg`,
        description: config.siteDescription,
      },
      shown.length > 0 && {
        '@type': 'ItemList',
        name: 'Featured and latest pieces',
        itemListElement: shown.slice(0, 12).map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `${config.siteUrl}/product/${product.slug}`,
          name: product.title,
        })),
      },
    ].filter(Boolean),
    body,
  });
}
