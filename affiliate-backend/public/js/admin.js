// Small helpers for the admin panel. Every page still works without them.

// 1. Ask "are you sure?" before sending any form that has data-confirm
//    (used by the delete buttons), and stop double clicks sending twice.
document.addEventListener('submit', (event) => {
  const message = event.target.dataset.confirm;
  if (message && !window.confirm(message)) {
    event.preventDefault();
    return;
  }
  const button = event.submitter;
  if (!button) return;
  // Wait a moment so the browser sends the form before the button is disabled.
  setTimeout(() => {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    if (button.dataset.busyLabel) {
      button.dataset.label = button.textContent;
      button.textContent = button.dataset.busyLabel;
    }
  });
});

// Coming back with the browser's Back button: make the buttons usable again.
window.addEventListener('pageshow', () => {
  for (const button of document.querySelectorAll('button[aria-busy]')) {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    if (button.dataset.label) button.textContent = button.dataset.label;
  }
});

// 2. Choosing an HTML file puts its code into the "Page code" box.
for (const picker of document.querySelectorAll('input[type="file"][data-fills]')) {
  const target = document.getElementById(picker.dataset.fills);
  const message = picker.parentElement.querySelector('[data-file-message]');
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    if (!file) return;
    const code = await file.text();
    const tooBig = code.length > 300000;
    message.hidden = !tooBig;
    message.textContent = tooBig ? 'This file is too large (maximum 300,000 characters).' : '';
    if (!tooBig) target.value = code;
  });
}

// 2b. "Fill from HTML": read a product page and copy its parts into the form.
//     The HTML is only read, never run (DOMParser does not run scripts).
const importPanel = document.querySelector('[data-import]');

const textOf = (element) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
const PRICE = /[$£€¥₹]\s?\d|\b\d+(?:[.,]\d{2})\s?(?:USD|EUR|GBP|dollars?)\b|\bprice[sd]?\b/i;

function readProductHtml(code) {
  const doc = new DOMParser().parseFromString(code, 'text/html');
  doc.querySelectorAll('script, style, noscript, svg, template, iframe').forEach((element) => element.remove());
  const meta = (key) =>
    doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content')?.trim() ?? '';
  const chrome = 'header, footer, nav, aside, form';
  const inChrome = (element) => Boolean(element.closest(chrome));

  // The list (or lines) right after a heading, up to the next heading.
  const headings = [...doc.querySelectorAll('h1, h2, h3, h4, h5, h6, strong, b, dt, summary, p')].filter(
    (element) => textOf(element).length > 0 && textOf(element).length < 60
  );
  function listsAfter(heading) {
    const items = [];
    // A bold word inside a paragraph ("<p><strong>Pros</strong></p>") starts from that paragraph.
    let node = /^(?:STRONG|B)$/.test(heading.tagName) ? heading.closest('p, li, dt, summary, div') ?? heading : heading;
    for (let steps = 0; (node = node.nextElementSibling) && steps < 6; steps++) {
      if (/^H[1-6]$/.test(node.tagName)) break;
      const found = node.matches('ul, ol') ? [node] : [...node.querySelectorAll('ul, ol')];
      for (const list of found) items.push([...list.querySelectorAll(':scope > li')].map(textOf).filter(Boolean));
      if (items.length) break;
    }
    return items;
  }
  function section(pattern) {
    for (const heading of headings) {
      if (!pattern.test(textOf(heading))) continue;
      const lists = listsAfter(heading);
      if (lists.length) return lists;
    }
    return [];
  }

  const both = section(/\bpros\b.*\bcons\b/i);
  const pros = section(/^(?:the )?(?:pros|what (?:we|i) (?:like|love)d?|likes|advantages|good)\b/i)[0] ?? both[0] ?? [];
  const cons = section(/^(?:the )?(?:cons|what (?:we|i) (?:didn.?t|don.?t) like|dislikes|drawbacks|disadvantages|downsides|bad)\b/i)[0] ?? both[1] ?? [];

  // Key details: two-column table rows, definition lists, or "Name: value" list items.
  const specs = [];
  for (const row of doc.querySelectorAll('tr')) {
    const cells = [...row.querySelectorAll('th, td')].map(textOf);
    if (cells.length === 2 && cells[0] && cells[1]) specs.push(`${cells[0].replace(/:$/, '')}: ${cells[1]}`);
  }
  for (const term of doc.querySelectorAll('dl > dt')) {
    const value = term.nextElementSibling?.tagName === 'DD' ? textOf(term.nextElementSibling) : '';
    if (value) specs.push(`${textOf(term).replace(/:$/, '')}: ${value}`);
  }
  for (const list of section(/spec|detail|feature|dimension|at a glance/i)) {
    for (const item of list) if (/^[^:]{1,60}:\s*\S/.test(item)) specs.push(item);
  }
  const cleanSpecs = [...new Set(specs)].filter((line) => !PRICE.test(line) && line.length <= 260).slice(0, 20);

  const firstH1 = textOf(doc.querySelector('h1'));
  const title = (meta('og:title') || firstH1 || textOf(doc.querySelector('title')))
    .replace(/\s+[|–—-]\s+[^|–—-]+$/, '')
    .slice(0, 150);

  const used = new Set([...pros, ...cons]);
  const paragraphs = [...doc.querySelectorAll('p')]
    .filter((p) => !inChrome(p) && !p.closest('li, td, dd'))
    .map(textOf)
    .filter((text) => text.length >= 40 && !used.has(text) && !/as an amazon associate/i.test(text));
  const shortDescription = (meta('description') || meta('og:description') || paragraphs[0] || '').slice(0, 300);
  const review = paragraphs.filter((text) => text !== shortDescription).join('\n\n').slice(0, 20000);

  // Photos: full https:// addresses only, no icons or logos.
  const images = [];
  const addImage = (address) => {
    try {
      const url = new URL(address);
      if (url.protocol === 'https:' && !/\.svg(?:$|\?)/i.test(url.pathname)) images.push(url.href);
    } catch {}
  };
  addImage(meta('og:image'));
  for (const image of doc.querySelectorAll('img')) {
    const small = ['width', 'height'].some((side) => Number(image.getAttribute(side)) > 0 && Number(image.getAttribute(side)) < 120);
    if (small || inChrome(image)) continue;
    addImage(image.getAttribute('src') || image.getAttribute('data-src') || (image.getAttribute('srcset') ?? '').split(/\s/)[0]);
  }

  const amazonLinks = [...doc.querySelectorAll('a[href]')]
    .map((link) => link.getAttribute('href').trim())
    .filter((href) => /^https:\/\/(?:[\w-]+\.)*(?:amazon\.[a-z.]+|amzn\.to)\//i.test(href));
  const amazon = amazonLinks.find((href) => /amzn\.to|[?&]tag=/i.test(href)) ?? amazonLinks[0] ?? '';

  return {
    title,
    category: meta('article:section') || meta('product:category'),
    short_description: shortDescription,
    full_description: review,
    pros: pros.join('\n'),
    cons: cons.join('\n'),
    specs: cleanSpecs.join('\n'),
    image_urls: [...new Set(images)].slice(0, 10).join('\n'),
    amazon_url: amazon,
  };
}

if (importPanel) {
  importPanel.hidden = false;
  const codeBox = importPanel.querySelector('#import_code');
  const status = importPanel.querySelector('[data-import-status]');
  const LABELS = {
    title: 'Title', category: 'Category', short_description: 'Short description', full_description: 'My review',
    pros: 'Pros', cons: 'Cons', specs: 'Key details', image_urls: 'Image URLs', amazon_url: 'Amazon link',
  };

  importPanel.querySelector('#import_file').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (file) codeBox.value = await file.text();
  });

  importPanel.querySelector('[data-import-run]').addEventListener('click', () => {
    const code = codeBox.value.trim();
    if (!code) {
      status.textContent = 'Paste the HTML code or choose a file first.';
      status.classList.add('failed');
      return;
    }
    const found = readProductHtml(code);
    const filled = [];
    const missing = [];
    for (const [name, value] of Object.entries(found)) {
      const box = document.getElementById(name);
      if (!box) continue;
      if (value) {
        box.value = value;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        filled.push(LABELS[name]);
      } else if (!box.value.trim()) {
        missing.push(LABELS[name]);
      }
    }
    if (typeof showPreviews === 'function') showPreviews();
    status.classList.toggle('failed', filled.length === 0);
    status.textContent = filled.length
      ? `Filled: ${filled.join(', ')}.${missing.length ? ` Not found, please fill in: ${missing.join(', ')}.` : ''} Check everything, then click "Save product".`
      : 'Nothing could be read from this HTML. Check that it is the product page code.';
    document.getElementById('title').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

// 3. Show small pictures of the image addresses typed in the product form.
const imageBox = document.querySelector('#image_urls');
const previewList = document.querySelector('[data-previews-for="image_urls"]');

function preview(address, index) {
  const item = document.createElement('li');
  const image = new Image();
  const caption = document.createElement('span');
  image.alt = '';
  caption.textContent = index === 0 ? 'Main image' : `Image ${index + 1}`;
  image.addEventListener('error', () => {
    item.classList.add('broken');
    caption.textContent = `Image ${index + 1} will not load`;
  });
  image.src = address;
  item.append(image, caption);
  return item;
}

function showPreviews() {
  const addresses = imageBox.value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('https://') && line.length > 'https://'.length)
    .slice(0, 10);
  previewList.replaceChildren(...addresses.map(preview));
}

if (imageBox && previewList) {
  let timer;
  imageBox.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(showPreviews, 600); // wait until typing pauses
  });
  showPreviews();
}

// 4. Upload photos: each one is made smaller in the browser, stored in your
//    Supabase project, and its address is added to the "Image URLs" box.
const photoPicker = document.querySelector('#photo_files');
const uploadStatus = document.querySelector('[data-upload-status]');

async function shrink(file) {
  if (file.type === 'image/gif') return file; // keeps the animation
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error('This kind of file cannot be read. Use a JPG or PNG photo.');
  });
  const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext('2d');
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);

  const encode = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await encode('image/webp');
  if (webp?.type === 'image/webp') return webp;
  context.globalCompositeOperation = 'destination-over'; // white behind see-through parts
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return encode('image/jpeg');
}

async function uploadPhoto(file) {
  const picture = await shrink(file);
  const response = await fetch('/admin/images', {
    method: 'POST',
    headers: { 'content-type': picture.type },
    body: picture,
  });
  if (response.redirected) throw new Error('You were logged out. Copy your text, then log in again.');
  const reply = await response.json().catch(() => ({}));
  if (!response.ok || !reply.url) {
    throw new Error(reply.error ?? (response.status === 413 ? 'The photo is too large.' : 'The upload failed. Try again.'));
  }
  return reply.url;
}

if (photoPicker && imageBox) {
  photoPicker.addEventListener('change', async () => {
    const files = [...photoPicker.files];
    if (files.length === 0) return;
    const saveButtons = document.querySelectorAll('button[form="product-form"]');
    for (const button of saveButtons) button.disabled = true; // wait for the addresses
    const failures = [];

    for (const [index, file] of files.entries()) {
      uploadStatus.textContent = `Uploading photo ${index + 1} of ${files.length}...`;
      try {
        const address = await uploadPhoto(file);
        imageBox.value = [imageBox.value.trim(), address].filter(Boolean).join('\n');
        showPreviews();
      } catch (error) {
        failures.push(`${file.name}: ${error.message}`);
      }
    }

    const added = files.length - failures.length;
    uploadStatus.textContent = [
      added > 0 ? `Added ${added} ${added === 1 ? 'photo' : 'photos'}. Click "Save product" to keep ${added === 1 ? 'it' : 'them'}.` : '',
      ...failures,
    ].filter(Boolean).join('\n');
    uploadStatus.classList.toggle('failed', failures.length > 0);
    for (const button of saveButtons) button.disabled = false;
    photoPicker.value = '';
  });
}
