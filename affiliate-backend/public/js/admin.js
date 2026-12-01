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

// 2. Show small pictures of the image addresses typed in the product form.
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
