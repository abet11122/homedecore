// Reads your settings from environment variables, in one place.
// If something important is missing, the app stops with a clear message.

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing setting ${name}. Locally: add it to the .env file. ` +
        'On Vercel: Project → Settings → Environment Variables, then redeploy.'
    );
  }
  return value;
}

function requiredSecret(name, minimumLength) {
  const value = required(name);
  if (value.length < minimumLength) {
    throw new Error(`${name} must be at least ${minimumLength} characters long.`);
  }
  return value;
}

const optional = (name, fallback) => process.env[name]?.trim() || fallback;

const port = Number(optional('PORT', '3000'));

// Vercel provides the production domain automatically; SITE_URL overrides it.
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const defaultSiteUrl = vercelDomain ? `https://${vercelDomain}` : `http://localhost:${port}`;

export const config = {
  port,
  supabaseUrl: required('SUPABASE_URL'),
  supabaseSecretKey: required('SUPABASE_SECRET_KEY'),
  adminPassword: requiredSecret('ADMIN_PASSWORD', 12),
  sessionSecret: requiredSecret('SESSION_SECRET', 32),
  siteUrl: optional('SITE_URL', defaultSiteUrl).replace(/\/+$/, ''),
  siteName: optional('SITE_NAME', 'Cozy Nest Ideas'),
  siteTagline: optional('SITE_TAGLINE', 'Considered interiors for real homes'),
  siteDescription: optional(
    'SITE_DESCRIPTION',
    'Hand-picked home decor with honest pros and cons, so you can choose with confidence.'
  ),
  // Added to style and script links (?v=...) so browsers fetch the new
  // files after every update instead of using an old saved copy.
  assetVersion: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) || Date.now().toString(36),
  // Ownership tags carried over from the old site, so Google Search Console
  // and AdSense still recognise you. Neither one tracks visitors.
  googleSiteVerification: optional('GOOGLE_SITE_VERIFICATION', 'TnMLs9NaIrs9_XiBl7Y_KbP7N8XfH5FxyUWXRRBnq4A'),
  adsenseAccount: optional('ADSENSE_ACCOUNT', 'ca-pub-8497285724891966'),
  // AdSense code on every public page: needed for Google to review the site,
  // and it shows ads once approved. Set ADSENSE_ADS=off to remove it.
  showAds: optional('ADSENSE_ADS', 'on').toLowerCase() !== 'off',
  // Your name as the person behind the site, shown on the About page.
  ownerName: optional('OWNER_NAME', ''),
  // Shown on the Contact page.
  contactEmail: optional('CONTACT_EMAIL', 'mmubasharshahzad40@gmail.com'),
};
