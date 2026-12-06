// Every database question the site asks lives in this file.

import { supabase } from './supabase.js';

export const PAGE_SIZE = 24;
const CHUNK_SIZE = 1000; // Supabase returns at most 1000 rows per request.
const CARD_COLUMNS = 'title, slug, short_description, category, category_slug, image_urls';

const products = () => supabase.from('products');

function unwrap({ data, error }) {
  if (!error) return data;
  const failure = new Error(`Database error: ${error.message}`);
  failure.code = error.code;
  throw failure;
}

// Newest first. Sorting by id too keeps the order stable between pages.
const newestFirst = (query) => query.order('created_at', { ascending: false }).order('id');

// Reads a long list in chunks until there is nothing left.
async function fetchAll(buildQuery) {
  const rows = [];
  for (let from = 0; ; from += CHUNK_SIZE) {
    const chunk = unwrap(await buildQuery().range(from, from + CHUNK_SIZE - 1));
    rows.push(...chunk);
    if (chunk.length < CHUNK_SIZE) return rows;
  }
}

// ── Public pages (published products only) ────────────────────────────

export async function listPublished({ page = 1, categorySlug } = {}) {
  const from = (page - 1) * PAGE_SIZE;
  let query = products().select(CARD_COLUMNS).eq('published', true);
  if (categorySlug) query = query.eq('category_slug', categorySlug);

  // Ask for one extra row: if it arrives, there is a next page.
  const rows = unwrap(await newestFirst(query).range(from, from + PAGE_SIZE));
  return { products: rows.slice(0, PAGE_SIZE), hasNext: rows.length > PAGE_SIZE };
}

// Products you ticked as "Featured", newest first.
export async function listFeatured(limit = 4) {
  const { data, error } = await newestFirst(
    products().select(CARD_COLUMNS).eq('published', true).eq('featured', true)
  ).limit(limit);
  // 42703: the database update that adds "featured" has not been run yet.
  if (error?.code === '42703') return [];
  return unwrap({ data, error });
}

export async function listCategories() {
  const rows = await fetchAll(() =>
    newestFirst(products().select('category, category_slug, image_urls').eq('published', true))
  );
  // One entry per category. The newest product decides how the name is
  // spelled and gives the category its photo (used by the homepage tiles).
  const found = new Map();
  for (const row of rows) {
    const entry = found.get(row.category_slug);
    if (!entry) found.set(row.category_slug, { slug: row.category_slug, name: row.category, image: row.image_urls?.[0] });
    else if (!entry.image) entry.image = row.image_urls?.[0];
  }
  return [...found.values()]
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function findPublishedBySlug(slug) {
  return unwrap(
    await products().select('*').eq('slug', slug).eq('published', true).maybeSingle()
  );
}

export function listSitemapEntries() {
  return fetchAll(() =>
    newestFirst(products().select('slug, category_slug, created_at, image_urls').eq('published', true))
  );
}

// ── Admin panel (everything, including drafts) ────────────────────────

export function listAll() {
  return fetchAll(() =>
    newestFirst(
      products().select(
        'id, title, slug, category, category_slug, pinterest_board, image_urls, pros, cons, specs, featured, created_at, published, full_description, custom_html'
      )
    )
  );
}

export async function listCategoryNames() {
  const rows = await fetchAll(() => newestFirst(products().select('category')));
  return [...new Set(rows.map((row) => row.category))].sort((a, b) => a.localeCompare(b));
}

export async function findById(id) {
  return unwrap(await products().select('*').eq('id', id).maybeSingle());
}

export async function createProduct(product) {
  return unwrap(await products().insert(product).select('*').single());
}

export async function updateProduct(id, changes) {
  return unwrap(await products().update(changes).eq('id', id).select('*').maybeSingle());
}

export async function deleteProduct(id) {
  return unwrap(await products().delete().eq('id', id).select('id').maybeSingle());
}
