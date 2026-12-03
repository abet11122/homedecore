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
