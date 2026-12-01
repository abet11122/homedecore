// The add / edit product form.

import { html } from '../../lib/html.js';
import { adminLayout } from './layout.js';

const field = ({ name, label, hint, control }) => html`
  <div class="field">
    <label for="${name}">${label}</label>
    ${hint && html`<p class="muted" id="${name}-hint">${hint}</p>`}
    ${control}
  </div>`;

function input(values, name, label, { hint, type = 'text', required = false, maxlength, list } = {}) {
  return field({
    name,
    label,
    hint,
    control: html`<input id="${name}" name="${name}" type="${type}" value="${values[name]}"
      ${required && html`required`}
      ${maxlength && html`maxlength="${maxlength}"`}
      ${list && html`list="${list}"`}
      ${hint && html`aria-describedby="${name}-hint"`}>`,
  });
}

function textarea(values, name, label, { hint, rows = 4, required = false, maxlength } = {}) {
  return field({
    name,
    label,
    hint,
    control: html`<textarea id="${name}" name="${name}" rows="${rows}"
      ${required && html`required`}
      ${maxlength && html`maxlength="${maxlength}"`}
      ${hint && html`aria-describedby="${name}-hint"`}>${values[name]}</textarea>`,
  });
}

function savedNotice(product) {
  return product.published
    ? html`<p class="notice" role="status">Saved. Your page is live at
        <a href="/product/${product.slug}" target="_blank" rel="noopener">/product/${product.slug}</a>
        (changes can take about a minute to appear).</p>`
    : html`<p class="notice" role="status">Saved as a draft.
        <a href="/admin/products/${product.id}/preview">Preview it</a>, then tick "Published" and save.</p>`;
}

export function formPage({ values, errors = [], existing, categories = [], message }) {
  const heading = existing ? 'Edit product' : 'Add product';
  const action = existing ? `/admin/products/${existing.id}` : '/admin/products';

  return adminLayout({
    title: heading,
    body: html`
      <div class="heading">
        <h1>${heading}</h1>
        ${existing && html`<a class="button" href="/admin/products/${existing.id}/preview">Preview</a>`}
      </div>

      ${message === 'saved' && existing && savedNotice(existing)}

      ${errors.length > 0 && html`<div class="notice error" role="alert">
        <strong>Not saved. Please fix:</strong>
        <ul>${errors.map((error) => html`<li>${error}</li>`)}</ul>
      </div>`}

      <form method="post" action="${action}" class="product-form">
        ${input(values, 'title', 'Title', { required: true, maxlength: 150 })}
        ${input(values, 'slug', 'URL slug', {
          maxlength: 80,
          hint: 'The page address: /product/your-slug. Leave empty to create it from the title. Changing it later breaks links you have already pinned.',
        })}
        ${textarea(values, 'short_description', 'Short description', {
          required: true,
          maxlength: 300,
          rows: 3,
          hint: 'Shown on product cards, and used as the Google and Pinterest description.',
        })}
        ${textarea(values, 'full_description', 'Full description', {
          required: true,
          maxlength: 20000,
          rows: 10,
          hint: 'Plain text. Leave an empty line between paragraphs. Do not mention prices.',
        })}
        <div class="two-columns">
          ${textarea(values, 'pros', 'Pros', { rows: 6, hint: 'One per line.' })}
          ${textarea(values, 'cons', 'Cons', { rows: 6, hint: 'One per line.' })}
        </div>
        ${input(values, 'category', 'Category', {
          required: true,
          maxlength: 60,
          list: 'category-options',
          hint: 'Pick an existing one or type a new one.',
        })}
        <datalist id="category-options">
          ${categories.map((name) => html`<option value="${name}"></option>`)}
        </datalist>
        ${textarea(values, 'image_urls', 'Image URLs', {
          required: true,
          rows: 5,
          hint: 'One https:// address per line (up to 10). The first one is the main image. Use photos you have the right to use.',
        })}
        ${input(values, 'amazon_url', 'Amazon affiliate link', {
          type: 'url',
          required: true,
          hint: 'A SiteStripe link: either amzn.to/... or an Amazon address containing tag=your-id.',
        })}
        ${input(values, 'pinterest_board', 'Pinterest board name', {
          maxlength: 100,
          hint: 'For your own reference. Visitors do not see it.',
        })}

        <label class="checkbox">
          <input type="checkbox" name="published" ${values.published && html`checked`}>
          Published (visible to visitors)
        </label>

        <div class="actions">
          <button type="submit" class="primary">Save product</button>
          <a class="button" href="/admin">Back to list</a>
        </div>
      </form>

      ${existing && html`<form method="post" action="/admin/products/${existing.id}/delete" class="delete-zone"
        data-confirm="Delete &quot;${existing.title}&quot; for good? This cannot be undone.">
        <button type="submit" class="danger">Delete this product</button>
      </form>`}`,
  });
}
