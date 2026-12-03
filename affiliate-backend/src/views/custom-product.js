// A product page made from the HTML you uploaded. Your design is kept, and
// the things every product page must have are added automatically: SEO tags,
// the Amazon disclosure and the Amazon button.
//
// Words you can type anywhere in your HTML:
//   {{amazon_button}}  the "Check price on Amazon" button, with the disclosure
//   {{amazon_link}}    just your affiliate link, for your own button
//   {{disclosure}}     the disclosure sentence
//   {{ad_slot}}        an empty ad space

import { escapeHtml, html, toPage } from '../lib/html.js';
import { DISCLOSURE, seoTags } from './layout.js';
import { productSeo } from './product.js';

// Your page runs sealed off from the rest of the site ("sandbox"), so a script
// inside uploaded HTML can never reach your admin panel.
export const CUSTOM_PAGE_SANDBOX =
  'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation';

const STYLES = `<style>
.pp-disclosure{margin:0;padding:10px 16px;text-align:center;font:14px/1.5 system-ui,sans-serif;color:#4a4036;background:#fbf4e6}
.pp-buy{padding:24px 16px 32px;text-align:center;background:#fbf4e6}
.pp-buy .pp-disclosure{padding:0 0 12px}
.pp-button{display:inline-block;padding:16px 32px;border-radius:999px;font:700 18px/1.3 system-ui,sans-serif;color:#fbf8f4;background:#173b32;text-decoration:none}
</style>`;

// One HTML tag, allowing ">" inside quoted values.
const tagPattern = (names) => new RegExp(`<(?:${names})\\b(?:"[^"]*"|'[^']*'|[^'">])*>`, 'gi');

// Remove the page's own title and SEO tags; the ones from the form replace them.
const withoutSeoTags = (markup) =>
  markup
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')
    .replace(tagPattern('meta'), (tag) =>
      /\b(?:name|property)\s*=\s*["']?(?:description|robots|og:|twitter:|article:published_time)/i.test(tag) ? '' : tag
    )
    .replace(tagPattern('link'), (tag) => (/\brel\s*=\s*["']?canonical\b/i.test(tag) ? '' : tag));

// Splits uploaded HTML into its parts. A snippet without <html> counts as body.
function split(source) {
  const htmlTag = source.match(/<html(\s[^>]*)?>/i);
  const headTag = source.match(/<head(\s[^>]*)?>/i);
  const bodyTag = source.match(/<body(\s[^>]*)?>/i);

  let head = '';
  let rest = source.replace(/<!doctype[^>]*>/i, '').replace(/<\/?html(\s[^>]*)?>/gi, '');

  if (headTag) {
    const start = rest.search(/<head(\s[^>]*)?>/i);
    const after = rest.slice(start).replace(/^<head(\s[^>]*)?>/i, '');
    const close = after.search(/<\/head\s*>|<body(\s[^>]*)?>/i);
    head = close === -1 ? after : after.slice(0, close);
    rest = close === -1 ? '' : after.slice(close).replace(/^<\/head\s*>/i, '');
  }

  if (bodyTag) {
    rest = rest.replace(/<body(\s[^>]*)?>/i, '');
    const end = rest.toLowerCase().lastIndexOf('</body');
    if (end !== -1) rest = rest.slice(0, end) + rest.slice(end).replace(/<\/body\s*>/i, '');
  }

  return {
    htmlAttributes: htmlTag?.[1] ?? ' lang="en"',
    bodyAttributes: bodyTag?.[1] ?? '',
    head: withoutSeoTags(head),
    body: headTag || bodyTag ? rest : withoutSeoTags(rest),
  };
}

const hrefOf = (tag) => {
  const match = tag.match(/\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  return match ? (match[1] ?? match[2] ?? match[3]).replaceAll('&amp;', '&') : null;
};

export function customProductPage({ product, preview = false }) {
  const link = escapeHtml(product.amazon_url);
  const disclosure = `<p class="pp-disclosure">${escapeHtml(DISCLOSURE)}</p>`;
  const buyBox = `<div class="pp-buy">${disclosure}<a class="pp-button" href="${link}" target="_blank" rel="sponsored nofollow noopener">Check price on Amazon</a></div>`;
  const words = {
    amazon_button: buyBox,
    amazon_link: link,
    disclosure: escapeHtml(DISCLOSURE),
    ad_slot: '<div class="ad-slot" data-ad-position="custom"></div>',
  };

  const page = split(product.custom_html);
  let body = page.body.replace(
    /\{\{\s*(amazon_button|amazon_link|disclosure|ad_slot)\s*\}\}/g,
    (_, word) => words[word]
  );

  // Mark your own links to the product as paid links.
  let hasLink = false;
  body = body.replace(tagPattern('a'), (tag) => {
    if (hrefOf(tag) !== product.amazon_url) return tag;
    hasLink = true;
    return /\srel\s*=/i.test(tag) ? tag : tag.replace(/^<a/i, '<a rel="sponsored nofollow noopener"');
  });

  if (!hasLink) body += buyBox;
  if (!body.includes(escapeHtml(DISCLOSURE))) body = disclosure + body;

  const seo = seoTags(productSeo(product, preview)).toString();
  return toPage(
    `
<html${page.htmlAttributes}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${seo}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${STYLES}
${page.head}
</head>
<body${page.bodyAttributes}>
${body}
</body>
</html>`
  );
}

// The admin preview: your page in a sealed frame under a bar that leads back.
export const customPreviewFrame = (product) => html`
  <p class="preview-bar">
    <span>Preview of your own page ${product.published ? '' : '(draft, visitors cannot see this yet)'}</span>
    <a class="button" href="/admin/products/${product.id}/edit">Back to editing</a>
  </p>
  <iframe class="preview-frame" title="Preview of ${product.title}"
    src="/admin/products/${product.id}/preview/page" sandbox="${CUSTOM_PAGE_SANDBOX}"></iframe>`;
