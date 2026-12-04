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
import { pinterestLink, productSeo } from './product.js';

// Your page runs sealed off from the rest of the site ("sandbox"), so a script
// inside uploaded HTML can never reach your admin panel.
export const CUSTOM_PAGE_SANDBOX =
  'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation';

const STYLES = `<style>
.pp-disclosure{margin:0;padding:10px 16px;text-align:center;font:14px/1.5 system-ui,sans-serif;color:#4a4036;background:#fbf4e6}
.pp-buy{padding:24px 16px 32px;text-align:center;background:#fbf4e6}
.pp-buy .pp-disclosure{padding:0 0 12px}
.pp-button{display:inline-block;padding:16px 32px;border-radius:999px;font:700 18px/1.3 system-ui,sans-serif;color:#fbf8f4;background:#173b32;text-decoration:none}
/* Ad placeholders stay hidden until real ad code is inside them. */
:is([class~="adslot"],[class~="ad-slot"],[class~="ad-space"],[class~="adspace"],[class~="ad-placeholder"]):not(:has(ins,iframe,script)){display:none!important}
.pp-pin{position:fixed;right:20px;bottom:20px;z-index:50;display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;font:600 15px/1 system-ui,sans-serif;color:#fff;background:#b60022;text-decoration:none;box-shadow:0 8px 24px -10px rgb(0 0 0/.5)}
.pp-bar{display:none}
@media (max-width:760px){
.pp-bar{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgb(255 253 251/.97);border-top:1px solid #e5dcd0}
.pp-bar .pp-button{flex:1;padding:14px 16px;font-size:16px;text-align:center}
.pp-bar .pp-pin{position:static;box-shadow:none}
.pp-pin.pp-float{display:none}
body{padding-bottom:76px}
}
</style>`;

// Links that lead nowhere ("#") get a real address, picked from their words.
const SITE_LINKS = [
  [/^(?:home|homepage)$/, '/'],
  [/^(?:products?|all products|shop|store|categories|category|browse)$/, '/products'],
  [/^about(?: us)?$/, '/about'],
  [/^contact(?: us)?$/, '/contact'],
  [/^privacy(?: policy)?$/, '/privacy-policy'],
  [/^(?:affiliate )?disclosure$/, '/disclosure'],
];
const plainText = (markup) => markup.replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;|&#\d+;/gi, ' ').replace(/\s+/g, ' ').trim();
const normalise = (text) => text.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

function fixDeadLinks(body, product, { products = [], categories = [] }) {
  const link = escapeHtml(product.amazon_url);
  return body.replace(/<a\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/a>/gi, (whole, attributes, inner, offset) => {
    const href = hrefOf(`<a${attributes}>`);
    if (href !== null && !/^(?:#|javascript:)?$/i.test(href.trim())) return whole;

    const words = normalise(plainText(inner));
    let target;
    if (/amazon|check price|buy|view deal|see price/.test(words)) {
      const rest = attributes.replace(/\s(?:href|rel|target)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      return `<a href="${link}" target="_blank" rel="sponsored nofollow noopener"${rest}>${inner}</a>`;
    }
    target = SITE_LINKS.find(([pattern]) => pattern.test(words))?.[1];
    target ??= categories.find((category) => normalise(category.name) === words) && `/category/${categories.find((category) => normalise(category.name) === words).slug}`;
    if (!target) {
      // "See the review" under a product name: find that product just before the link.
      const before = normalise(plainText(body.slice(Math.max(0, offset - 400), offset)) + ' ' + words);
      const match = products
        .filter((item) => item.slug !== product.slug && normalise(item.title).length > 3)
        .find((item) => before.includes(normalise(item.title)));
      target = match ? `/product/${match.slug}` : '/products';
    }
    const rest = attributes.replace(/\shref\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    return `<a href="${escapeHtml(target)}"${rest}>${inner}</a>`;
  });
}

// Pictures saved next to the HTML file ("photo.webp") do not exist on the
// site: they show the product's uploaded photos instead, in order.
function fixLocalImages(markup, product) {
  let next = 0;
  return markup.replace(tagPattern('img'), (tag) => {
    const src = tag.match(/\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const value = src ? (src[1] ?? src[2] ?? src[3]).trim() : '';
    if (/^(?:https?:|data:|\/\/|\/)/i.test(value) || product.image_urls.length === 0) return tag;
    const photo = escapeHtml(product.image_urls[next++ % product.image_urls.length]);
    const withoutSrc = tag.replace(/\s(?:src|srcset)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    return withoutSrc.replace(/^<img/i, `<img src="${photo}"`);
  });
}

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

// siteLinks: { products, categories } so "#" links can point to real pages.
export function customProductPage({ product, preview = false, siteLinks = {} }) {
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

  body = fixLocalImages(fixDeadLinks(body, product, siteLinks), product);

  // Mark your own links to the product as paid links.
  let hasLink = false;
  body = body.replace(tagPattern('a'), (tag) => {
    if (hrefOf(tag) !== product.amazon_url) return tag;
    hasLink = true;
    return /\srel\s*=/i.test(tag) ? tag : tag.replace(/^<a/i, '<a rel="sponsored nofollow noopener"');
  });

  if (!hasLink) body += buyBox;
  if (!body.includes(escapeHtml(DISCLOSURE))) body = disclosure + body;

  // Always there: Save to Pinterest, and on phones an Amazon bar at the bottom.
  const pin = escapeHtml(pinterestLink(product));
  body += `
<a class="pp-pin pp-float" href="${pin}" target="_blank" rel="noopener">Save to Pinterest</a>
<div class="pp-bar"><a class="pp-button" href="${link}" target="_blank" rel="sponsored nofollow noopener">Check price on Amazon</a><a class="pp-pin" href="${pin}" target="_blank" rel="noopener" aria-label="Save to Pinterest">Save</a></div>`;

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
