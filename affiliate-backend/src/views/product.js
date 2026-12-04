// A single product page. Its title, description and social-sharing tags are
// built automatically from the product you saved.

import { config } from '../config.js';
import { html } from '../lib/html.js';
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

// Product data for Google ("structured data"). There is no price in it on
// purpose: prices are never shown on this site.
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

export function productPage({ product, categories, related = [], preview = false }) {
  const [mainImage, ...moreImages] = product.image_urls;

  const body = html`
    ${preview && html`<p class="preview-banner">
      Preview ${product.published ? '' : '(draft, visitors cannot see this yet)'}
      <a href="/admin/products/${product.id}/edit">Back to editing</a>
    </p>`}

    <article class="${preview ? 'product is-preview' : 'product'}">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a> <span aria-hidden="true">/</span>
        <a href="/products">Products</a> <span aria-hidden="true">/</span>
        <a href="/category/${product.category_slug}">${product.category}</a>
      </nav>

      <div class="product-top">
        <div class="gallery">
          <img class="gallery-main" src="${mainImage}" alt="${product.title}" fetchpriority="high" decoding="async">
          ${moreImages.length > 0 && html`<div class="gallery-more">
            ${moreImages.map(
              (url, index) => html`<a href="${url}" target="_blank" rel="noopener">
                <img src="${url}" alt="${product.title}, photo ${index + 2}" loading="lazy">
              </a>`
            )}
          </div>`}
        </div>

        <div class="product-summary">
          <a class="summary-category" href="/category/${product.category_slug}">${product.category}</a>
          <h1>${product.title}</h1>
          <p class="lead">${product.short_description}</p>

          ${product.pros.length > 0 && html`<ul class="summary-points">
            ${product.pros.slice(0, 3).map((item) => html`<li>${item}</li>`)}
          </ul>`}

          <div class="buy-box">
            <a class="amazon-button" href="${product.amazon_url}" target="_blank" rel="sponsored nofollow noopener">Check price on Amazon</a>
            <p class="disclosure">${DISCLOSURE}</p>
          </div>
          <a class="pin-button" href="${pinterestLink(product)}" target="_blank" rel="noopener">Save to Pinterest</a>
        </div>
      </div>

      ${adSlot('top')}

      <div class="product-body">
      <section class="review">
        <h2>My review</h2>
        ${paragraphs(product.full_description)}
      </section>

      ${adSlot('middle')}

      ${(product.pros.length > 0 || product.cons.length > 0) && html`<div class="pros-cons">
        ${checkList('Pros', 'pros', product.pros)}
        ${checkList('Cons', 'cons', product.cons)}
      </div>`}

      ${(product.specs ?? []).length > 0 && html`<section class="specs">
        <h2>Key details</h2>
        <dl>
          ${product.specs.map((line) => {
            const [name, value] = splitSpec(line);
            return html`<div><dt>${name}</dt><dd>${value}</dd></div>`;
          })}
        </dl>
      </section>`}

      <div class="buy-box buy-box-end">
        <p class="buy-box-title">${product.title}</p>
        <a class="amazon-button" href="${product.amazon_url}" target="_blank" rel="sponsored nofollow noopener">Check price on Amazon</a>
        <p class="disclosure">${DISCLOSURE}</p>
      </div>

      ${adSlot('bottom')}
      </div>
    </article>

    <div class="mobile-buy-bar">
      <a class="amazon-button" href="${product.amazon_url}" target="_blank" rel="sponsored nofollow noopener">Check price on Amazon</a>
    </div>

    ${related.length > 0 && html`<section class="related">
      <h2>You may also like</h2>
      ${productGrid(related, 'h3')}
    </section>`}`;

  return layout({
    ...productSeo(product, preview),
    categories,
    active: product.category_slug,
    body,
  });
}
