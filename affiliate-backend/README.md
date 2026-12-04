# Affiliate product pages

Node.js + Express + Supabase, ready for Vercel. You add products in a private admin panel, and each published product gets its own page at `/product/<slug>`.

This folder is self-contained. It does not change the Astro site in the folder above it.

## 1. Folder structure

```
affiliate-backend/
├── server.js               starts the app
├── package.json            project name, commands, libraries
├── package-lock.json       exact library versions (created by npm)
├── .env.example            list of settings to copy into .env
├── .gitignore              files Git must never save (passwords!)
├── .vercelignore           files the Vercel CLI must never upload
├── supabase/
│   └── schema.sql          creates the database table
├── public/                 files sent to the browser as they are
│   ├── css/site.css        look of the public pages
│   ├── css/admin.css       look of the admin panel
│   ├── js/admin.js         "are you sure?" before deleting
│   └── favicon.svg         browser tab icon
└── src/
    ├── config.js           reads your settings
    ├── lib/
    │   ├── supabase.js     database connection
    │   ├── products.js     all database reads and writes
    │   ├── validate.js     checks the admin form
    │   ├── images.js       stores uploaded photos
    │   ├── slug.js         makes web addresses from text
    │   ├── html.js         builds HTML safely
    │   └── auth.js         password login and protection
    ├── routes/
    │   ├── public.js       visitor addresses
    │   └── admin.js        admin addresses
    └── views/              the HTML
        ├── layout.js       header, footer, SEO tags
        ├── listing.js      product grid (home and category)
        ├── home.js         homepage
        ├── pages.js        About, Contact, Disclosure, Privacy
        ├── product.js      single product page
        ├── custom-product.js  product page made from your own HTML
        ├── error.js        "not found" and "something went wrong"
        └── admin/
            ├── layout.js   admin frame
            ├── icons.js    small icons
            ├── login.js    password screen
            ├── dashboard.js   overview
            ├── list.js     product list and buttons
            ├── store-pages.js Categories and Site pages
            └── form.js     add / edit form
```

## 2. What each file does

| File | In simple words |
|---|---|
| `server.js` | The front door. Sends `/admin` requests to the admin code, everything else to the public code, and shows error pages. |
| `package.json` | Says the app needs two libraries (Express and Supabase) and defines `npm run dev` and `npm start`. |
| `.env.example` | A template of your settings. Your real values go in `.env`. |
| `.gitignore`, `.vercelignore` | Keep your `.env` file out of GitHub and out of uploads. |
| `supabase/schema.sql` | Builds the `products` table and locks it so only your server can use it. |
| `src/config.js` | Reads the settings and stops with a clear message if one is missing. |
| `src/lib/supabase.js` | Opens the database connection with your secret key. |
| `src/lib/products.js` | The only file that asks the database for things: list, find, create, update, delete. |
| `src/lib/validate.js` | Cleans the form, refuses prices, and checks the Amazon link has your affiliate tag. |
| `src/lib/slug.js` | Turns "Oak Bench & Shelf" into `oak-bench-and-shelf`. |
| `src/lib/html.js` | Makes sure text you type can never run as code on a page. |
| `src/lib/auth.js` | Checks your password, gives your browser a signed login cookie, blocks requests from other websites and slows password guessing. |
| `src/routes/public.js` | Homepage, category pages, product pages, `sitemap.xml`, `robots.txt`. |
| `src/routes/admin.js` | Log in, list, add, edit, preview, publish, unpublish, delete. |
| `src/views/*.js` | The HTML for each page. SEO tags are filled in from the product. |
| `public/*` | Styling, one small script and the icon. |

### The database table

| Column | Meaning |
|---|---|
| `id` | Unique ID (automatic) |
| `title`, `slug` | Name and web address |
| `short_description`, `full_description` | Card text and page text |
| `pros`, `cons` | Lists |
| `category` | Category name you type |
| `category_slug` | Address form of the category (automatic, added for category pages) |
| `image_urls` | List of image addresses, first is the main one |
| `amazon_url` | Your affiliate link |
| `pinterest_board` | Your own note, not shown to visitors |
| `created_at` | Date added (automatic) |
| `published` | Visible or not |

## 3. Set up on your computer

You need Node.js 24 (`node --version`).

### Step 1: create the database

1. Sign in at [supabase.com](https://supabase.com) and create a **New project**.
2. Open **SQL Editor** → **New query**.
3. Paste everything from `supabase/schema.sql` and click **Run**. You should see "Success".
4. Copy your **Project URL** (the **Connect** button at the top).
5. Copy a **Secret key** from **Settings → API Keys** (starts with `sb_secret_`). Not the publishable key.

### Step 2: install and configure (PowerShell)

```powershell
cd "d:\my sites\pintrest\Mub_home_decore\affiliate-backend"
npm install
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
notepad .env
```

In `.env`, fill in:

- `SUPABASE_URL` and `SUPABASE_SECRET_KEY` from step 1
- `ADMIN_PASSWORD`: a long password you do not use anywhere else (12+ characters)
- `SESSION_SECRET`: the long random text printed by the `node -e` command
- `SITE_NAME` and `SITE_DESCRIPTION`: your brand (optional)

### Step 3: run

```powershell
npm run dev
```

- Site: <http://localhost:3000>
- Admin: <http://localhost:3000/admin>

Stop it with `Ctrl+C`. After editing `.env`, stop and start again.

### Step 4: add your first product

1. Log in, click **Add product**, fill in the form.
2. Click **Save product**, then **Preview**.
3. Tick **Published** and save, or press **Publish** in the list.

**Where do image addresses come from?** In Supabase open **Storage**, create a **public** bucket, upload your photo and copy its URL. Use only photos you have the right to use; do not save pictures from Amazon listings.

## 4. Deploy to Vercel

Create a **new, separate** Vercel project. Do not reuse the project that runs your existing website.

**Check your plan first.** Vercel limits the free Hobby plan to personal, non-commercial use. A site that earns from affiliate links or ads is very likely commercial, so expect to need Pro, or ask Vercel before launching.

### Option A: through GitHub (recommended)

1. Save the code to GitHub:

   ```powershell
   cd "d:\my sites\pintrest\Mub_home_decore"
   git add affiliate-backend
   git status
   git commit -m "Add affiliate backend"
   git push
   ```

   In the `git status` list, make sure there is no `.env` file.
2. On [vercel.com](https://vercel.com): **Add New → Project**, import the repository.
3. Set **Root Directory** to `affiliate-backend`. The framework should show as **Express**.
4. Under **Environment Variables** add `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `SESSION_SECRET`, and optionally `SITE_NAME` and `SITE_DESCRIPTION`.
5. Click **Deploy**.

Every later `git push` redeploys it.

### Option B: from your computer

```powershell
cd "d:\my sites\pintrest\Mub_home_decore\affiliate-backend"
npx vercel@latest login
npx vercel@latest link
```

When asked about linking to an **existing** project, answer **No** and give it a new name. The code directory is `./`.

```powershell
npx vercel@latest env add SUPABASE_URL production
npx vercel@latest env add SUPABASE_SECRET_KEY production
npx vercel@latest env add ADMIN_PASSWORD production
npx vercel@latest env add SESSION_SECRET production
npx vercel@latest --prod
```

### After the first deploy

1. Optional: add your own domain in **Project → Settings → Domains** (for example `shop.yourdomain.com`).
2. Set `SITE_URL` to your final address, such as `https://shop.yourdomain.com` (no slash at the end), then **redeploy**. Setting changes only apply after a redeploy.
3. Test: log in at `/admin`, publish a product, open its page.
4. Submit `https://your-address/sitemap.xml` in Google Search Console.

## 5. Use your own HTML and CSS

- **Styles:** replace or edit `public/css/site.css`. Images and scripts go in `public/` too (`public/images/logo.png` is served at `/images/logo.png`).
- **Header and footer:** edit `src/views/layout.js`.
- **Product cards:** `src/views/listing.js`. **Product page:** `src/views/product.js`.
- Paste your HTML between the backticks and put product data in with `${...}`, for example `<h1>${product.title}</h1>`.
- Keep the disclosure line, the `rel="sponsored nofollow noopener"` on the Amazon link, and the SEO tags.
- Do **not** add `public/index.html`: it would replace the database homepage.

## Your own HTML page for one product

In the product form, **Your own page** lets you choose an HTML file (or paste its code). That page then replaces the normal page for that product only.

- If your database was created before this feature, run this once in the Supabase SQL Editor:

  ```sql
  alter table public.products add column if not exists custom_html text not null default '';
  ```

- Use one complete file with the CSS inside it. Images and other files need full `https://` addresses.
- Still fill in title, short description, category, image and Amazon link: cards, search results and social sharing use them.
- SEO tags and the disclosure are added for you. Type `{{amazon_button}}` where you want the button. Without it (and without your own link to the product), the button is added at the bottom. `{{amazon_link}}`, `{{disclosure}}` and `{{ad_slot}}` also work.
- Prices in the visible text are refused.
- Scripts in your page run sealed off ("sandboxed") so they can never reach the admin panel. Some scripts, including AdSense and analytics, may not work on these pages.
- To go back to the normal page, delete all the code and save.

## The admin dashboard

Log in at `/admin`. The menu on the left (a top bar on phones) has:

- **Dashboard**: product numbers, products that need attention (fewer than two photos, no key details, or no pros and cons) and the latest products.
- **Products**: search, and tabs for All, Published, Drafts, Featured and Needs attention.
- **Add product**, **Categories** (product counts, and "Add" fills the category in for you) and **Site pages** (links to every page, the sitemap, robots.txt and ads.txt).

## Affiliate site pages

- **Home** (`/`): introduction, featured picks (tick **Featured** on a product), categories and latest products.
- **All products** (`/products`) with a category filter, and **category pages** (`/category/<name>`).
- **Product pages** (`/product/<slug>`): photos, **My review** (the review box), pros and cons, **Key details**, two "Check price on Amazon" buttons with the disclosure, related products, and product data for Google without any price.
- **About, Contact, Affiliate disclosure, Privacy policy**. Update the privacy policy before adding AdSense or analytics.
- `public/ads.txt` is a copy of the main website's file, so it keeps working when your domain points here.

Databases created before December 2026 need `supabase/update-2026-12.sql` run once in the SQL Editor.

## Photos, Pinterest and related products

- In the product form, **Upload photos** stores pictures in your Supabase project (a public bucket called `product-images`) and fills in their addresses. Large photos are made smaller first.
- Every normal product page has a **Save to Pinterest** button and shows up to four more products from the same category.
- The header and footer follow the Cozy Nest Ideas colours and link to the About, Privacy, Disclosure and Contact pages of your main website. Check that your privacy policy also covers this shop.

## 6. Adding AdSense later

Each product page has three ad spaces. They are hidden while empty; the admin **Preview** outlines them.

1. Paste the AdSense `<script>` tag where the comment is in the `<head>` in `src/views/layout.js`.
2. In `src/views/product.js`, put your ad unit code inside the `<div>` in `adSlot`. Use `position` (`top`, `middle`, `bottom`) if you want a different unit in each.
3. Create `public/ads.txt` with the line AdSense gives you.
4. Add a privacy policy page before applying. This project does not include one.

## 7. Good to know

- Changes appear on the public site within about a minute (pages are cached for 60 seconds).
- The price check catches common forms such as `$20`, `15 €`, `USD 30` or `25 dollars`. It cannot catch every wording, or text inside images, so check those yourself.
- Changing a product's slug breaks links you already shared on Pinterest.
- Changing `ADMIN_PASSWORD` logs out all old sessions.
- Five wrong passwords cause a 15 minute pause. On Vercel this counter is not shared between server copies, so rely on a long password.

## 8. If something goes wrong

| Problem | Fix |
|---|---|
| `Missing setting ...` | Fill that value in `.env`, or in Vercel's Environment Variables and redeploy. |
| `node: .env: not found` | Run `Copy-Item .env.example .env` inside this folder. |
| "Something went wrong" page | Read the terminal, or Vercel → your project → **Logs**. |
| Log says `Could not find the table` | Run `schema.sql` in the Supabase SQL Editor. |
| Log says `permission denied` or `Invalid API key` | Use the **secret** key, and run `schema.sql` again. |
| Log says `fetch failed` | Check `SUPABASE_URL`, and that the Supabase project is not paused. |
| "Request blocked" when saving | Open the admin using the same address shown in the browser bar; some privacy extensions remove the needed header. |
