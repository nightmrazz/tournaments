# private/

Files here are **never committed** (see `.gitignore`); only this README is tracked.

Put here everything that must not end up in the repository:

- `.env.local` — Supabase keys for local runs (Vite reads env files from this folder, see `vite.config.ts`).
  Copy `.env.example` from the project root to `private/.env.local` and fill in:
  ```
  VITE_SUPABASE_URL=https://xxxx.supabase.co
  VITE_SUPABASE_ANON_KEY=your-anon-public-key
  ```
- Database exports, participant contact lists, notes with passwords, the Supabase `service_role` key, etc.

On Vercel / Railway the same `VITE_*` variables are set in the project settings instead — this folder is not uploaded.
Never put the `service_role` / secret key into any `VITE_*` variable: everything named `VITE_*` ends up in the public website code.
