// Asks "are you sure?" before sending any form that has data-confirm
// (used by the delete buttons).

document.addEventListener('submit', (event) => {
  const message = event.target.dataset.confirm;
  if (message && !window.confirm(message)) {
    event.preventDefault();
  }
});
