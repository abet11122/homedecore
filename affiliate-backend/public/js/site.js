// Small extras for product pages. Without this file everything still works:
// the photo thumbnails simply open the full photo, and "Copy link" stays hidden.

// Photo gallery: a thumbnail shows its photo in the big frame.
document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const main = gallery.querySelector('.gallery-main');
  const counter = gallery.querySelector('[data-gallery-index]');
  const thumbs = [...gallery.querySelectorAll('.gallery-thumbs a')];

  const show = (thumb) => {
    if (!thumb) return;
    main.src = thumb.href;
    main.alt = thumb.querySelector('img').alt;
    thumbs.forEach((other) => other.removeAttribute('aria-current'));
    thumb.setAttribute('aria-current', 'true');
    if (counter) counter.textContent = thumb.dataset.index;
  };

  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return; // open in a new tab as usual
      event.preventDefault();
      show(thumb);
    });
  });

  // Swipe on phones, arrow keys on the big photo.
  const step = (direction) => {
    const current = thumbs.findIndex((thumb) => thumb.hasAttribute('aria-current'));
    show(thumbs[(current + direction + thumbs.length) % thumbs.length]);
  };
  let startX = null;
  main.addEventListener('touchstart', (event) => { startX = event.touches[0].clientX; }, { passive: true });
  main.addEventListener('touchend', (event) => {
    if (startX === null || thumbs.length < 2) return;
    const distance = event.changedTouches[0].clientX - startX;
    if (Math.abs(distance) > 40) step(distance < 0 ? 1 : -1);
    startX = null;
  });
  if (thumbs.length > 1) {
    main.tabIndex = 0;
    main.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
    });
  }
});

// "Copy link" button.
document.querySelectorAll('[data-copy-link]').forEach((button) => {
  if (!navigator.clipboard) return;
  button.hidden = false;
  const label = button.querySelector('[data-copy-label]');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.querySelector('link[rel="canonical"]')?.href || location.href);
      label.textContent = 'Link copied';
    } catch {
      label.textContent = 'Could not copy';
    }
    setTimeout(() => { label.textContent = 'Copy link'; }, 2000);
  });
});

// Section tabs: underline the section being read.
const tabs = [...document.querySelectorAll('.section-tabs a')];
if (tabs.length && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        tabs.forEach((tab) => {
          if (tab.hash === `#${entry.target.id}`) tab.setAttribute('aria-current', 'location');
          else tab.removeAttribute('aria-current');
        });
      });
    },
    { rootMargin: '-30% 0px -60% 0px' }
  );
  tabs.forEach((tab) => {
    const target = document.getElementById(tab.hash.slice(1));
    if (target) observer.observe(target);
  });
}

// Phones: the Amazon bar at the bottom shows only when no big Amazon button
// is on screen, so there is always exactly one clear way to buy.
const buyBar = document.querySelector('.mobile-buy-bar');
const bigButtons = [...document.querySelectorAll('.buy-box, .buy-box-end')];
if (buyBar && bigButtons.length && 'IntersectionObserver' in window) {
  const onScreen = new Set();
  buyBar.classList.add('is-hidden');
  const buttonObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) onScreen.add(entry.target);
      else onScreen.delete(entry.target);
    });
    buyBar.classList.toggle('is-hidden', onScreen.size > 0);
  });
  bigButtons.forEach((box) => buttonObserver.observe(box));
}
