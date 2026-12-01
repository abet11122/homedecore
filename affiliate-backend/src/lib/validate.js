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
  category: '', image_urls: '', amazon_url: '', pinterest_board: '', published: false,
};

// Database row -> text for the edit form.
export const toFormValues = (product) => ({
  ...product,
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
  };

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
  checkText('full_description', 'Full description', 20000);
  checkText('category', 'Category', 60);

  if (product.title && !product.slug) {
    fail('slug', 'Type a URL slug using English letters or numbers.');
  }
  if (product.category && !product.category_slug) {
    fail('category', 'Category needs at least one English letter or number.');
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
    ['full_description', 'Full description', product.full_description],
    ['pros', 'Pros', product.pros.join('\n')],
    ['cons', 'Cons', product.cons.join('\n')],
    ['category', 'Category', product.category],
  ];
  for (const [field, label, text] of publicText) {
    if (mentionsPrice(text)) {
      fail(field, `${label} seems to mention a price. Prices are not allowed on the site, so please remove it.`);
    }
  }

  return { values, product, errors, fieldErrors };
}
