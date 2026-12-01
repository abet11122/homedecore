// A single product page. Its title, description and social-sharing tags are
// built automatically from the product you saved.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { DISCLOSURE, layout } from './layout.js';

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

export function productPage({ product, categories, preview = false }) {
  const [mainImage, ...moreImages] = product.image_urls;

  const body = html`
    ${preview && html`<p class="preview-banner">
      Preview ${product.published ? '' : '(draft, visitors cannot see this yet)'}
      <a href="/admin/products/${product.id}/edit">Back to editing</a>
    </p>`}

    <article class="${preview ? 'product is-preview' : 'product'}">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a> <span aria-hidden="true">/</span>
        <a href="/category/${product.category_slug}">${product.category}</a>
      </nav>

      <h1>${product.title}</h1>
      <p class="lead">${product.short_description}</p>

      ${adSlot('top')}

      <div class="gallery">
        <img class="gallery-main" src="${mainImage}" alt="${product.title}">
        ${moreImages.length > 0 && html`<div class="gallery-more">
          ${moreImages.map(
            (url, index) => html`<a href="${url}" target="_blank" rel="noopener">
              <img src="${url}" alt="${product.title}, photo ${index + 2}" loading="lazy">
            </a>`
          )}
        </div>`}
      </div>

      <div class="buy-box">
        <p class="disclosure">${DISCLOSURE}</p>
        <a class="amazon-button" href="${product.amazon_url}" target="_blank" rel="sponsored nofollow noopener">Check price on Amazon</a>
      </div>

      <div class="description">${paragraphs(product.full_description)}</div>

      ${adSlot('middle')}

      ${(product.pros.length > 0 || product.cons.length > 0) && html`<div class="pros-cons">
        ${checkList('Pros', 'pros', product.pros)}
        ${checkList('Cons', 'cons', product.cons)}
      </div>`}

      ${adSlot('bottom')}
    </article>`;

  return layout({
    title: `${product.title} | ${config.siteName}`,
    description: metaDescription(product.short_description),
    path: `/product/${product.slug}`,
    image: mainImage,
    imageAlt: product.title,
    type: 'article',
    publishedAt: product.created_at,
    noindex: preview,
    categories,
    activeCategory: product.category_slug,
    body,
  });
}
