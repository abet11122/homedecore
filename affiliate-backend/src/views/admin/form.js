// The add / edit product form.

import { html } from '../../lib/html.js';
import { backIcon, errorIcon, successIcon } from './icons.js';
import { adminLayout } from './layout.js';
import { statusBadge } from './list.js';

// One labelled box: its name, a short explanation, the input and any error.
// "control" receives the attributes that connect the input to those texts.
function field({ name, label, hint, error, optional = false, control }) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ');
  const attributes = html`id="${name}" name="${name}"
    ${describedBy && html`aria-describedby="${describedBy}"`}
    ${error && html`aria-invalid="true"`}`;

  return html`
    <div class="field">
      <label for="${name}">${label} ${optional && html`<span class="optional">Optional</span>`}</label>
      ${hint && html`<p class="hint" id="${name}-hint">${hint}</p>`}
      ${control(attributes)}
      ${error && html`<p class="field-error" id="${name}-error">${errorIcon}<span>${error}</span></p>`}
    </div>`;
}

function savedNotice(product) {
  const message = product.published
    ? html`Saved. Your page is live at
        <a href="/product/${product.slug}" target="_blank" rel="noopener">/product/${product.slug}</a>
        (changes can take about a minute to appear).`
    : html`Saved as a draft.
        <a href="/admin/products/${product.id}/preview">Preview it</a>, then tick "Published" and save.`;
  return html`<div class="notice" role="status">${successIcon}<p>${message}</p></div>`;
}

export function formPage({ values, errors = [], fieldErrors = {}, existing, categories = [], message }) {
  const heading = existing ? 'Edit product' : 'Add product';
  const action = existing ? `/admin/products/${existing.id}` : '/admin/products';

  const input = (name, label, { type = 'text', required = false, maxlength, list, placeholder, prefix, ...rest } = {}) =>
    field({
      name,
      label,
      error: fieldErrors[name],
      optional: !required,
      ...rest,
      control: (attributes) => {
        const box = html`<input ${attributes} type="${type}" value="${values[name]}"
          ${required && html`required`}
          ${maxlength && html`maxlength="${maxlength}"`}
          ${list && html`list="${list}"`}
          ${placeholder && html`placeholder="${placeholder}"`}>`;
        return prefix
          ? html`<div class="input-group"><span aria-hidden="true">${prefix}</span>${box}</div>`
          : box;
      },
    });

  const textarea = (name, label, { rows = 4, required = false, maxlength, placeholder, code, ...rest } = {}) =>
    field({
      name,
      label,
      error: fieldErrors[name],
      optional: !required,
      ...rest,
      control: (attributes) => html`<textarea ${attributes} rows="${rows}"
        ${code && html`class="code" spellcheck="false"`}
        ${required && html`required`}
        ${maxlength && html`maxlength="${maxlength}"`}
        ${placeholder && html`placeholder="${placeholder}"`}>${values[name]}</textarea>`,
    });

  return adminLayout({
    title: heading,
    section: existing ? 'products' : 'new',
    exact: !existing,
    body: html`
      <a class="back-link" href="/admin/products">${backIcon} Back to products</a>
      <div class="page-head">
        <h1>${heading}</h1>
      </div>

      ${message === 'saved' && existing && savedNotice(existing)}

      ${errors.length > 0 && html`<div class="notice error" role="alert">
        ${errorIcon}
        <div>
          <strong>Not saved. Please fix:</strong>
          <ul>${errors.map((error) => html`<li>${error}</li>`)}</ul>
        </div>
      </div>`}

      <div class="editor">
        <form id="product-form" class="editor-main" method="post" action="${action}">
          <section class="panel section import-panel" data-import hidden>
            <h2>Fill from HTML</h2>
            <p class="hint">Have the product as an HTML page? Paste its code or choose the file, then click "Fill the form". The title, descriptions, photos, pros, cons, key details and Amazon link are copied into the boxes below. Check them, then save.</p>
            <div class="field">
              <label for="import_file">Choose an HTML file <span class="optional">Optional</span></label>
              <input id="import_file" type="file" accept=".html,.htm,text/html">
            </div>
            <div class="field">
              <label for="import_code">Or paste the HTML code</label>
              <textarea id="import_code" rows="6" class="code" spellcheck="false" placeholder="<!doctype html>"></textarea>
            </div>
            <div class="import-actions">
              <button type="button" class="primary" data-import-run>Fill the form</button>
              <p class="import-status" data-import-status role="status"></p>
            </div>
          </section>

          <section class="panel section">
            <h2>Basics</h2>
            ${input('title', 'Title', { required: true, maxlength: 150 })}
            ${input('category', 'Category', {
              required: true,
              maxlength: 60,
              list: 'category-options',
              hint: 'Pick an existing one or type a new one.',
            })}
            <datalist id="category-options">
              ${categories.map((name) => html`<option value="${name}"></option>`)}
            </datalist>
            ${input('slug', 'URL slug', {
              maxlength: 80,
              prefix: '/product/',
              hint: 'Leave empty to create it from the title. Changing it later breaks links you have already pinned.',
            })}
          </section>

          <section class="panel section">
            <h2>Description and review</h2>
            ${textarea('short_description', 'Short description', {
              required: true,
              maxlength: 300,
              rows: 3,
              hint: 'Shown on product cards, and used as the Google and Pinterest description.',
            })}
            ${textarea('full_description', 'My review', {
              optional: false,
              maxlength: 20000,
              rows: 10,
              hint: 'Your own notes on this product, shown under "My review". Write something unique for every product. Leave an empty line between paragraphs. Do not mention prices.',
            })}
          </section>

          <section class="panel section">
            <h2>Pros, cons and key details</h2>
            <div class="two-columns">
              ${textarea('pros', 'Pros', { rows: 6, hint: 'One per line.' })}
              ${textarea('cons', 'Cons', { rows: 6, hint: 'One per line.' })}
            </div>
            <div class="field-gap"></div>
            ${textarea('specs', 'Key details', {
              rows: 5,
              placeholder: 'Material: Solid oak\nSize: 90 x 35 x 45 cm\nAssembly: Required',
              hint: 'One per line, as "Name: value". Shown as a table on the product page. No prices.',
            })}
          </section>

          <section class="panel section">
            <h2>Images and links</h2>
            <div class="field">
              <label for="photo_files">Upload photos <span class="optional">Optional</span></label>
              <p class="hint">Choose pictures from your computer or phone. Their addresses are added below. Use only photos you have the right to use.</p>
              <input id="photo_files" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple>
              <p class="upload-status" data-upload-status role="status"></p>
            </div>
            ${textarea('image_urls', 'Image URLs', {
              required: true,
              rows: 4,
              placeholder: 'https://',
              hint: 'Filled in when you upload. You can also paste https:// addresses, one per line (up to 10). The first one is the main image.',
            })}
            <ul class="previews" data-previews-for="image_urls" aria-label="Image previews"></ul>
            ${input('amazon_url', 'Amazon affiliate link', {
              type: 'url',
              required: true,
              placeholder: 'https://amzn.to/',
              hint: 'A SiteStripe link: either amzn.to/... or an Amazon address containing tag=your-id.',
            })}
            ${input('pinterest_board', 'Pinterest board name', {
              maxlength: 100,
              hint: 'For your own reference. Visitors do not see it.',
            })}
          </section>

          <section class="panel section">
            <h2>Your own page</h2>
            <div class="field">
              <label for="custom_html_file">Choose an HTML file <span class="optional">Optional</span></label>
              <p class="hint">If you add a page here, it replaces the normal product page. Cards, search titles and the address still come from the boxes above.</p>
              <input id="custom_html_file" type="file" accept=".html,.htm,text/html" data-fills="custom_html">
              <p class="field-error" data-file-message hidden></p>
            </div>
            ${textarea('custom_html', 'Page code', {
              rows: 12,
              code: true,
              placeholder: '<!doctype html>',
              hint: 'One complete HTML file with its styles inside. Images need full https:// addresses. Put {{amazon_button}} where you want the Amazon button; if you leave it out, the button is added at the bottom. Delete all the code to go back to the normal page.',
            })}
          </section>
        </form>

        <aside class="editor-side">
          <section class="panel section">
            <div class="side-head">
              <h2>Publishing</h2>
              ${existing && statusBadge(existing.published)}
            </div>
            <label class="checkbox">
              <input type="checkbox" name="published" form="product-form" ${values.published && html`checked`}>
              <span>
                Published
                <span class="hint">Visitors can see this product.</span>
              </span>
            </label>
            <label class="checkbox">
              <input type="checkbox" name="featured" form="product-form" ${values.featured && html`checked`}>
              <span>
                Featured
                <span class="hint">Show it in "Featured picks" on the homepage.</span>
              </span>
            </label>
            <button type="submit" form="product-form" class="primary" data-busy-label="Saving...">Save product</button>
            ${existing && html`<a class="button" href="/admin/products/${existing.id}/preview">Preview</a>
              <p class="hint">Preview shows the last saved version.</p>`}
          </section>

          ${existing && html`<form method="post" action="/admin/products/${existing.id}/delete" class="delete-zone"
            data-confirm="Delete &quot;${existing.title}&quot; for good? This cannot be undone.">
            <button type="submit" class="danger">Delete this product</button>
          </form>`}
        </aside>
      </div>`,
  });
}
