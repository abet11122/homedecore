// About, Contact, Affiliate disclosure and Privacy policy.
// The wording describes how this site works today. If you add advertising
// (AdSense), analytics or a newsletter, update the privacy policy first.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { DISCLOSURE, layout } from './layout.js';

const UPDATED = '4 December 2026';

const infoPage = ({ path, title, description, lede, updated, categories, body }) =>
  layout({
    title: `${title} | ${config.siteName}`,
    description,
    path,
    categories,
    active: path,
    body: html`<article class="info-page">
      <h1>${title}</h1>
      ${lede && html`<p class="lead">${lede}</p>`}
      ${updated && html`<p class="updated">Last updated ${updated}</p>`}
      ${body}
    </article>`,
  });

const contactLink = html`<a href="/contact">contact page</a>`;

export const aboutPage = ({ categories }) =>
  infoPage({
    path: '/about',
    title: 'About',
    description: `What ${config.siteName} is, how products are chosen and how to read each product page.`,
    lede: `${config.siteName} collects home decor products with short, plain notes on what each one is good for.`,
    categories,
    body: html`
      <h2>What you will find here</h2>
      <p>Every product page has my notes on the product, its main pros and cons, the key details and a link to the product on Amazon.</p>
      <p>A product being listed here does not mean I have tested it myself. Where my notes are based on my own use, the review says so.</p>

      <h2>Why there are no prices</h2>
      <p>Prices on Amazon change often, so this site never shows them. Use the "Check price on Amazon" button to see the current price, delivery options and availability.</p>

      <h2>How the site is paid for</h2>
      <p>The Amazon links are affiliate links. ${DISCLOSURE} Read the <a href="/disclosure">affiliate disclosure</a> for details.</p>

      <h2>Questions and corrections</h2>
      <p>If something on a product page is wrong or out of date, please tell me through the ${contactLink}. Include the page address so I can find it quickly.</p>`,
  });

export const contactPage = ({ categories }) =>
  infoPage({
    path: '/contact',
    title: 'Contact',
    description: `How to contact ${config.siteName} about a product, a correction or a privacy request.`,
    lede: 'For corrections, questions about a product page, partnership enquiries or privacy requests, email me.',
    categories,
    body: html`
      <p class="contact-email"><a href="mailto:${config.contactEmail}">${config.contactEmail}</a></p>
      <p>Please include the address of the page you are writing about.</p>
      <p>I cannot help with orders, deliveries or returns. For those, contact Amazon or the seller directly.</p>`,
  });

export const disclosurePage = ({ categories }) =>
  infoPage({
    path: '/disclosure',
    title: 'Affiliate disclosure',
    description: `How ${config.siteName} earns money from Amazon affiliate links.`,
    updated: UPDATED,
    categories,
    body: html`
      <h2>Amazon Associates</h2>
      <p><strong>${DISCLOSURE}</strong></p>
      <p>${config.siteName} is a participant in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.</p>

      <h2>What this means for you</h2>
      <p>When you click a "Check price on Amazon" button and then buy something, this site may earn a commission. You do not pay anything extra.</p>
      <p>Prices, availability and delivery terms are set by Amazon and its sellers and can change at any time. Check them on Amazon before you buy.</p>

      <h2>Independence</h2>
      <p>No brand pays to be listed on this site. If a product is ever sponsored or was given to me for free, that product page will say so clearly.</p>

      <h2>Questions</h2>
      <p>Ask about any link through the ${contactLink}.</p>`,
  });

export const privacyPage = ({ categories }) =>
  infoPage({
    path: '/privacy-policy',
    title: 'Privacy policy',
    description: `What information ${config.siteName} handles when you visit, and your privacy rights.`,
    updated: UPDATED,
    categories,
    body: html`
      <p>This page explains what happens to information about you when you visit ${config.siteName}. There are no accounts, newsletter or forms for visitors on this site.</p>

      <h2>Information involved in a visit</h2>
      <p>The site is hosted by Vercel. To deliver a page, the hosting provider receives ordinary technical information such as your IP address, the page requested, the time, the referring page and basic browser details. These records are used to deliver the site, keep it available and investigate abuse.</p>
      <p>Product photos are stored with Supabase, and the fonts are loaded from Google Fonts. Your browser requests those files directly from them, so they also receive your IP address and browser details.</p>

      <h2>Cookies</h2>
      <p>This site does not set cookies for visitors and does not use analytics or advertising trackers. A cookie is only set for the site owner when they log in to the private admin area.</p>

      <h2>Links to Amazon and Pinterest</h2>
      <p>When you follow a "Check price on Amazon" link, Amazon can record that you came from this site so that a commission can be paid. The "Save to Pinterest" button is a plain link and loads nothing from Pinterest until you click it. Once you are on Amazon or Pinterest, their own privacy policies apply.</p>

      <h2>Your rights</h2>
      <p>If you are in the UK or the European Economic Area, you have the right to ask for a copy of personal data held about you, to have it corrected or erased, and to object to how it is used. You can also complain to your national data protection authority. If you live in California, you have similar rights under the CCPA. This site does not sell personal information.</p>
      <p>Requests about data held by Vercel, Supabase, Google, Amazon or Pinterest need to be made to those companies, because this site cannot access their records.</p>

      <h2>Contact</h2>
      <p>Send any privacy question or request through the ${contactLink}.</p>`,
  });
