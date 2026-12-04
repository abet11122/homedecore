// A tiny HTML helper. Anything placed inside html`...${here}...` is escaped
// automatically, so text typed in the admin form can never run as code.

class SafeHtml {
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

function render(value) {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  if (value === null || value === undefined || value === false) return '';
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let output = strings[0];
  values.forEach((value, index) => {
    output += render(value) + strings[index + 1];
  });
  return new SafeHtml(output);
}

// Text that is already safe (for example JSON made safe by jsonForScript).
export const raw = (value) => new SafeHtml(String(value));

// JSON for a <script type="application/ld+json"> tag. "<" is escaped so the
// data can never close the script tag early.
export const jsonForScript = (data) =>
  raw(JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));

// Finishes a page: adds the doctype and returns plain text ready to send.
export const toPage = (content) => `<!doctype html>${content}`;
