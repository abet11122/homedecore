// The "page not found" and "something went wrong" pages.

import { config } from '../config.js';
import { html } from '../lib/html.js';
import { layout } from './layout.js';

function messagePage(heading, message) {
  return layout({
    title: `${heading} | ${config.siteName}`,
    description: message,
    path: '/',
    noindex: true,
    body: html`<div class="page-heading">
      <h1>${heading}</h1>
      <p>${message}</p>
      <p><a href="/products">Browse all products</a> or <a href="/">go to the homepage</a>.</p>
    </div>`,
  });
}

export const notFoundPage = () =>
  messagePage('Page not found', 'That page does not exist or is no longer available.');

export const errorPage = (status) =>
  status === 500
    ? messagePage('Something went wrong', 'Please try again in a moment.')
    : messagePage('Request not accepted', 'The request could not be processed.');
