## Project

An Amazon affiliate store built with Node.js, Express and Supabase, deployed on Vercel. All code is in `affiliate-backend/` (Vercel Root Directory). The old Astro blog has been removed.

## Development

```
cd affiliate-backend
npm install
npm run dev
```

Settings go in `affiliate-backend/.env` (template: `.env.example`). Never commit `.env`.

Database changes: `affiliate-backend/supabase/schema.sql` for new databases, plus dated update files in the same folder for existing ones.
