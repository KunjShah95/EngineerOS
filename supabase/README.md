# EngineerOS — Supabase setup

1. Create a project at https://supabase.com (free tier is fine).
2. Log in to the CLI with an account that can access the project, then link
   it:

   ```bash
   npx supabase@3 login
   npx supabase@3 link --project-ref <project-ref>
   ```

3. Preview, then apply, every pending migration in `migrations/`:

   ```bash
   npx supabase@3 db push --remote --dry-run
   npx supabase@3 db push --remote
   ```

   `--remote` matters: CLI v3 targets the local stack without it. Files run in filename order, and each applied version is recorded in the
   project's migration history. See [Migrations](#migrations) below.
4. Go to **Project Settings → API** and copy the project URL and the `anon`
   public key.
5. Create `.env.local` at the repo root:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   ```

   Optional features (see `.env.example`):

   - **GitHub integration** — `GITHUB_CLIENT_ID` + `GITHUB_CLIENT_SECRET`
     (create an OAuth App at github.com/settings/developers with callback
     `http://localhost:3000/api/auth/github/callback`).
   - **AI summary / PDF chat / voice transcription** — `OPENAI_API_KEY`.
     Without it, summaries are local-extractive, PDF answers quote the
     closest passage, and voice notes are stored without transcripts.

6. Restart the dev server (`npm run dev`).

## Migrations

- **Always apply migrations with `supabase db push --remote`, not the SQL editor.** SQL
  run by hand isn't recorded in the migration history, so the next push tries
  to run it again and fails on objects that already exist.
- **Never edit a migration that has been applied.** Add a new one with
  `npx supabase@3 migration new <name>`.
- Check what is applied with `npx supabase@3 migration list --remote`.

If a migration was already run by hand, first confirm that all of its schema
and data changes are in the database. Then record it without re-running it:

```bash
npx supabase@3 migration repair <version> --status applied --remote
```

> `src/types/database.ts` is hand-written: update it by hand when a migration
> changes the schema. See "Types" in the root `README.md` for the generated
> baseline.
