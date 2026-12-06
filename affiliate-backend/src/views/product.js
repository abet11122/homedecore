// A single product page. Its title, description and social-sharing tags are
// built automatically from the product you saved.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { icon } from './icons.js';
import { DISCLOSURE, breadcrumbLd, layout } from './layout.js';
import { productGrid } from './listing.js';

// Search results show about 160 characters. Cut at a word, not mid-word.
function metaDescription(text) {
  if (text.length <= 160) return text;
  return `${text.slice(0, 157).replace(/\s+\S*$/, '')}...`;
}

// A blank line starts a new paragraph; a single line break stays a line break.
const paragraphs = (text) =>
  text.split(/\n\s*\n/).map(
    (block) => html`<p>${block.split('\n').map((line, index) => (index ? html`<br>${line}` : line))}</p>`
  );

// Empty on purpose. To show an ad, paste your AdSense unit code between the
// opening and closing <div> tags.
const adSlot = (position) => html`<div class="ad-slot" data-ad-position="${position}"></div>`;

const checkList = (heading, className, items) =>
  items.length > 0 &&
  html`<section class="${className}">
    <h2>${heading}</h2>
    <ul>${items.map((item) => html`<li>${item}</li>`)}</ul>
  </section>`;

// "Material: Oak" -> ["Material", "Oak"].
export const splitSpec = (line) => {
  const at = line.indexOf(':');
  return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
};

// Who wrote the review: your name if OWNER_NAME is set, otherwise the site.
const reviewAuthor = () =>
  config.ownerName
    ? { '@type': 'Person', name: config.ownerName, url: `${config.siteUrl}/about` }
    : { '@type': 'Organization', name: config.siteName, url: `${config.siteUrl}/` };

const notesLd = (items) => ({
  '@type': 'ItemList',
  itemListElement: items.map((name, index) => ({ '@type': 'ListItem', position: index + 1, name })),
});

// "2026-12-06T..." -> "6 December 2026".
const readableDate = (timestamp) =>
  timestamp &&
  new Date(timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Product data for Google ("structured data"). There is no price in it on
// purpose: prices are never shown on this site. The review, with its pros
// and cons, can show in search results as an editorial review.
const productJsonLd = (product) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: product.title,
  description: product.short_description,
  image: product.image_urls,
  category: product.category,
  url: `${config.siteUrl}/product/${product.slug}`,
  ...((product.specs ?? []).length > 0 && {
    additionalProperty: product.specs.map((line) => {
      const [name, value] = splitSpec(line);
      return { '@type': 'PropertyValue', name, value };
    }),
  }),
  review: {
    '@type': 'Review',
    name: `${product.title} review`,
    author: reviewAuthor(),
    publisher: { '@type': 'Organization', name: config.siteName },
    ...(product.created_at && { datePublished: product.created_at.slice(0, 10) }),
    reviewBody: product.short_description,
    ...(product.pros.length > 0 && { positiveNotes: notesLd(product.pros) }),
    ...(product.cons.length > 0 && { negativeNotes: notesLd(product.cons) }),
  },
});

// The SEO details of a product page, built from what you saved: the product
// name and category make each title and description unique.
export const productSeo = (product, preview = false) => ({
  title: `${product.title} (${product.category}) | ${config.siteName}`,
  description: metaDescription(`${product.title}, ${product.category}: ${product.short_description}`),
  path: `/product/${product.slug}`,
  image: product.image_urls[0],
  imageAlt: product.title,
  type: 'product',
  noindex: preview,
  jsonLd: [
    productJsonLd(product),
    breadcrumbLd([
      ['Home', '/'],
      ['Products', '/products'],
      [product.category, `/category/${product.category_slug}`],
      [product.title, `/product/${product.slug}`],
    ]),
  ],
});

// A plain link to Pinterest's save screen: no tracking script on your page.
export const pinterestLink = (product) =>
  `https://www.pinterest.com/pin/create/button/?${new URLSearchParams({
    url: `${config.siteUrl}/product/${product.slug}`,
    media: product.image_urls[0],
    description: `${product.title}. ${product.short_description}`,
  })}`;

const amazonButton = (product, className = 'amazon-button') =>
  html`<a class="${className}" href="${product.amazon_url}" target="_blank" rel="sponsored nofollow noopener">
    <span>Check price on Amazon</span>${icon.arrow}
  </a>`;

export function productPage({ product, categories, related = [], preview = false }) {
  const images = product.image_urls;
  const specs = product.specs ?? [];
  const hasProsCons = product.pros.length > 0 || product.cons.length > 0;

  // The tabs under the photos, one per section that has content.
  const sections = [
    ['review', 'Review'],
    hasProsCons && ['pros-cons', 'Pros & cons'],
    specs.length > 0 && ['details', 'Key details'],
  ].filter(Boolean);

  const body = html`
    ${preview && html`<p class="preview-banner">
      Preview ${product.published ? '' : '(draft, visitors cannot see this yet)'}
      <a href="/admin/products/${product.id}/edit">Back to editing</a>
    </p>`}

    <article class="${preview ? 'product is-preview' : 'product'}">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a> <span aria-hidden="true">/</span>
        <a href="/products">Products</a> <span aria-hidden="true">/</span>
        <a href="/category/${product.category_slug}">${product.category}</a> <span aria-hidden="true">/</span>
        <span aria-current="page">${product.title}</span>
      </nav>

      <div class="product-top">
        <div class="${images.length > 1 ? 'gallery has-thumbs' : 'gallery'}" data-gallery>
          <figure class="gallery-stage">
            <img class="gallery-main" src="${images[0]}" alt="${product.title}" width="900" height="1125" fetchpriority="high" decoding="async">
            ${images.length > 1 && html`<figcaption class="gallery-count"><span data-gallery-index>1</span> / ${images.length}</figcaption>`}
          </figure>
          ${images.length > 1 && html`<ul class="gallery-thumbs" aria-label="More photos">
            ${images.map(
              (url, index) => html`<li><a href="${url}" target="_blank" rel="noopener" data-index="${index + 1}"${index === 0 ? html` aria-current="true"` : ''}>
                <img src="${url}" alt="${product.title}, photo ${index + 1}" width="120" height="120" loading="${index < 5 ? 'eager' : 'lazy'}" decoding="async">
              </a></li>`
            )}
          </ul>`}
        </div>

        <div class="product-summary">
          <a class="badge" href="/category/${product.category_slug}">${product.category}</a>
          <h1>${product.title}</h1>
          <p class="byline">
            Reviewed by <a href="/about">${config.ownerName || config.siteName}</a>
            ${product.created_at && html`<span aria-hidden="true">&middot;</span> <time datetime="${product.created_at.slice(0, 10)}">${readableDate(product.created_at)}</time>`}
          </p>
          <p class="lead">${product.short_description}</p>

          ${product.pros.length > 0 && html`<div class="highlights">
            <p class="highlights-title">Why we like it</p>
            <ul class="summary-points">
              ${product.pros.slice(0, 4).map((item) => html`<li>${item}</li>`)}
            </ul>
          </div>`}

          <div class="buy-box">
            ${amazonButton(product)}
            <p class="disclosure">${DISCLOSURE}</p>
          </div>

          <ul class="trust">
            <li>${icon.tag}<span>Today&rsquo;s price, shown on Amazon</span></li>
            <li>${icon.lock}<span>Secure checkout with Amazon</span></li>
            <li>${icon.truck}<span>Delivery and returns by Amazon</span></li>
          </ul>

          <div class="share">
            <a class="share-button pin-button" href="${pinterestLink(product)}" target="_blank" rel="noopener">${icon.pin}<span>Save to Pinterest</span></a>
            <button class="share-button" type="button" data-copy-link hidden>${icon.link}<span data-copy-label>Copy link</span></button>
          </div>
        </div>
      </div>

      ${adSlot('top')}

      ${sections.length > 1 && html`<nav class="section-tabs" aria-label="On this page">
        <ul>${sections.map(([id, label]) => html`<li><a href="#${id}">${label}</a></li>`)}</ul>
      </nav>`}

      <div class="product-layout">
        <div class="product-body">
          <section class="review" id="review">
            <h2>Our review</h2>
            ${paragraphs(product.full_description)}
          </section>

          ${adSlot('middle')}

          ${hasProsCons && html`<div class="pros-cons" id="pros-cons">
            ${checkList('What we like', 'pros', product.pros)}
            ${checkList('Keep in mind', 'cons', product.cons)}
          </div>`}

          ${specs.length > 0 && html`<section class="specs" id="details">
            <h2>Key details</h2>
            <dl>
              ${specs.map((line) => {
                const [name, value] = splitSpec(line);
                return html`<div><dt>${name}</dt><dd>${value}</dd></div>`;
              })}
            </dl>
          </section>`}

          ${adSlot('bottom')}
        </div>

        <aside class="side-buy" aria-label="Buy this product">
          <div class="side-card">
            <img src="${images[0]}" alt="" width="96" height="96" loading="lazy" decoding="async">
            <div>
              <p class="side-category">${product.category}</p>
              <p class="side-title">${product.title}</p>
            </div>
            ${amazonButton(product)}
            <p class="disclosure">${DISCLOSURE}</p>
          </div>
        </aside>
      </div>

      <section class="buy-box-end" aria-label="Where to buy">
        <img src="${images[0]}" alt="" width="200" height="200" loading="lazy" decoding="async">
        <div class="buy-box-end-text">
          <p class="buy-box-kicker">Ready to make it yours?</p>
          <p class="buy-box-title">${product.title}</p>
          <p class="buy-box-note">See today&rsquo;s price, delivery options and reviews on Amazon.</p>
        </div>
        <div class="buy-box-end-action">
          ${amazonButton(product)}
          <p class="disclosure">${DISCLOSURE}</p>
        </div>
      </section>
    </article>

    <div class="mobile-buy-bar">
      <img src="${images[0]}" alt="" width="48" height="48" loading="lazy" decoding="async">
      <p class="mobile-buy-title">${product.title}</p>
      <a class="amazon-button" href="${product.amazon_url}" target="_blank" rel="sponsored nofollow noopener">View on Amazon</a>
    </div>

    ${related.length > 0 && html`<section class="related">
      <div class="section-head">
        <h2>You may also like</h2>
        <a href="/category/${product.category_slug}">More ${product.category}</a>
      </div>
      ${productGrid(related, 'h3')}
    </section>`}

    <script src="/js/site.js?v=${config.assetVersion}" defer></script>`;

  return layout({
    ...productSeo(product, preview),
    categories,
    active: product.category_slug,
    body,
  });
}
