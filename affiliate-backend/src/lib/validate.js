// Checks the admin form before anything is saved. It also protects two
// Amazon rules: no prices in your text, and a real affiliate link.

import { slugify } from './slug.js';

const AMAZON_DOMAINS = [
  'amazon.com', 'amazon.ca', 'amazon.com.mx', 'amazon.com.br', 'amazon.co.uk',
  'amazon.de', 'amazon.fr', 'amazon.it', 'amazon.es', 'amazon.nl', 'amazon.se',
  'amazon.pl', 'amazon.com.be', 'amazon.ie', 'amazon.com.tr', 'amazon.ae',
  'amazon.sa', 'amazon.eg', 'amazon.in', 'amazon.co.jp', 'amazon.com.au',
  'amazon.sg', 'amazon.co.za',
];

// Things that look like a price: "$20", "15 €", "USD 30", "25 dollars", "Rs 500".
const PRICE_PATTERNS = [
  /[$£€¥₹₨]\s*\d/,
  /\d\s*[$£€¥₹₨]/,
  /\b(?:USD|GBP|EUR|CAD|AUD|INR|PKR|AED)\s*\d/i,
  /\d\s*(?:USD|GBP|EUR|CAD|AUD|INR|PKR|AED)\b/i,
  /\d\s*(?:dollars?|bucks|euros?|rupees?)\b/i,
  /\bRs\.?\s*\d/,
];

export const mentionsPrice = (text) => PRICE_PATTERNS.some((pattern) => pattern.test(text));

export const MAX_CUSTOM_HTML = 300_000; // characters

const CURRENCY_ENTITIES = { dollar: '$', pound: '£', euro: '€', yen: '¥', nbsp: ' ' };

// The words a visitor would read in a piece of HTML (no code, styles or tags).
export const visibleText = (markup) =>
  markup
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<(?:"[^"]*"|'[^']*'|[^'">])*>/g, ' ')
    .replace(/&(dollar|pound|euro|yen|nbsp);/g, (_, name) => CURRENCY_ENTITIES[name])
    .replace(/&#(x?)([0-9a-f]{1,6});/gi, (entity, hex, digits) => {
      const code = parseInt(digits, hex ? 16 : 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    });

const isHttpsUrl = (value) => URL.canParse(value) && new URL(value).protocol === 'https:';

// Returns an error message, or null when the link is fine.
export function amazonLinkError(value) {
  if (!isHttpsUrl(value)) {
    return 'The Amazon link must be a full web address starting with https://';
  }
  const url = new URL(value);
  const host = url.hostname.toLowerCase();

  // amzn.to short links already contain your affiliate ID.
  if (host === 'amzn.to') return null;

  const isAmazon = AMAZON_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  if (!isAmazon) {
    return 'The Amazon link must point to an Amazon website or be an amzn.to short link.';
  }
  if (!url.searchParams.get('tag')) {
    return 'This Amazon link has no "tag=" in it, so you would not earn anything. Copy it from the SiteStripe bar while signed in to Amazon Associates.';
  }
  return null;
}

const clean = (value) =>
  typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
const oneLine = (value) => clean(value).replace(/\s+/g, ' ');
const lines = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean);
// Pros and cons: one per line, with any typed bullet ("- ", "• ") removed.
const bulletList = (value) => lines(value).map((line) => line.replace(/^[-*•]\s+/, ''));

export const EMPTY_FORM = {
  title: '', slug: '', short_description: '', full_description: '', pros: '', cons: '',
  category: '', image_urls: '', amazon_url: '', pinterest_board: '', custom_html: '',
  specs: '', featured: false, published: false,
};

// Columns added after the first version. They are only sent to the database
// when they hold something, so the site keeps working before the update.
const LATER_COLUMNS = ['custom_html', 'specs', 'featured'];
const isEmpty = (value) => !value || (Array.isArray(value) && value.length === 0);

// Database row -> text for the edit form.
export const toFormValues = (product) => ({
  ...product,
  custom_html: product.custom_html ?? '',
  specs: (product.specs ?? []).join('\n'),
  featured: product.featured ?? false,
  pros: product.pros.join('\n'),
  cons: product.cons.join('\n'),
  image_urls: product.image_urls.join('\n'),
});

// Submitted form -> { values (to refill the form), product (to save),
// errors and fieldErrors (what to fix) }.
export function parseProductForm(body, existing) {
  const values = {
    title: oneLine(body.title),
    slug: oneLine(body.slug),
    short_description: oneLine(body.short_description),
    full_description: clean(body.full_description),
    pros: clean(body.pros),
    cons: clean(body.cons),
    category: oneLine(body.category),
    image_urls: clean(body.image_urls),
    amazon_url: clean(body.amazon_url),
    pinterest_board: oneLine(body.pinterest_board),
    custom_html: clean(body.custom_html),
    specs: clean(body.specs),
    featured: body.featured === 'on',
    published: body.published === 'on',
  };

  const product = {
    ...values,
    // Typed slug first. Otherwise keep the current address (so old links keep
    // working), and for a new product build it from the title.
    slug: slugify(values.slug || existing?.slug || values.title),
    category_slug: slugify(values.category),
    pros: bulletList(values.pros),
    cons: bulletList(values.cons),
    image_urls: lines(values.image_urls),
    // "Material: Oak" lines; spaces around the colon are tidied.
    specs: bulletList(values.specs).map((line) => line.replace(/\s*:\s*/, ': ')),
  };
  for (const column of LATER_COLUMNS) {
    if (isEmpty(product[column]) && isEmpty(existing?.[column])) delete product[column];
  }

  const errors = []; // every problem, listed at the top of the form
  const fieldErrors = {}; // the first problem for each box, shown under it
  const fail = (field, message) => {
    errors.push(message);
    fieldErrors[field] ??= message;
  };

  const checkText = (field, label, maximum) => {
    if (!product[field]) fail(field, `${label} is required.`);
    else if (product[field].length > maximum) {
      fail(field, `${label} is too long (maximum ${maximum} characters).`);
    }
  };
  checkText('title', 'Title', 150);
  checkText('short_description', 'Short description', 300);
  // With your own page, the full description is not shown, so it may stay empty.
  if (product.full_description || !values.custom_html) {
    checkText('full_description', 'My review', 20000);
  }
  checkText('category', 'Category', 60);

  if (values.custom_html.length > MAX_CUSTOM_HTML) {
    fail('custom_html', 'Your page is too large (maximum 300,000 characters). Link to images instead of putting them inside the file.');
  }

  if (product.title && !product.slug) {
    fail('slug', 'Type a URL slug using English letters or numbers.');
  }
  if (product.category && !product.category_slug) {
    fail('category', 'Category needs at least one English letter or number.');
  }

  const specs = product.specs ?? [];
  if (specs.length > 20) fail('specs', 'Key details: use at most 20 lines.');
  if (specs.some((line) => !/^[^:]{1,60}: .{1,200}$/.test(line))) {
    fail('specs', 'Key details: write each line as "Name: value", for example "Material: Solid oak".');
  }

  for (const [field, label] of [['pros', 'Pros'], ['cons', 'Cons']]) {
    if (product[field].length > 20) fail(field, `${label}: use at most 20 lines.`);
    if (product[field].some((item) => item.length > 200)) {
      fail(field, `${label}: keep each line under 200 characters.`);
    }
  }

  if (product.image_urls.length === 0) fail('image_urls', 'Add at least one image URL.');
  if (product.image_urls.length > 10) fail('image_urls', 'Use at most 10 images.');
  if (product.image_urls.some((url) => !isHttpsUrl(url) || url.length > 2000)) {
    fail('image_urls', 'Every image line must be a web address starting with https://');
  }

  const linkError = amazonLinkError(product.amazon_url);
  if (linkError) fail('amazon_url', linkError);

  if (product.pinterest_board.length > 100) {
    fail('pinterest_board', 'Pinterest board name is too long (maximum 100 characters).');
  }

  // These fields are visible to visitors, so none of them may contain a price.
  const publicText = [
    ['title', 'Title', product.title],
    ['short_description', 'Short description', product.short_description],
    ['full_description', 'My review', product.full_description],
    ['specs', 'Key details', specs.join('\n')],
    ['pros', 'Pros', product.pros.join('\n')],
    ['cons', 'Cons', product.cons.join('\n')],
    ['category', 'Category', product.category],
    ['custom_html', 'Your own page', visibleText(values.custom_html.slice(0, MAX_CUSTOM_HTML))],
  ];
  for (const [field, label, text] of publicText) {
    if (mentionsPrice(text)) {
      fail(field, `${label} seems to mention a price. Prices are not allowed on the site, so please remove it.`);
    }
  }

  return { values, product, errors, fieldErrors };
}
