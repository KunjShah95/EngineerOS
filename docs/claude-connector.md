# Claude connector

EngineerOS can be added to Claude as a custom connector. A user pastes one URL, signs in with their EngineerOS account, and Claude can then work in their workspace:

| Tool | Does |
| --- | --- |
| `search_workspace` | Search notes, tasks and decision records by words |
| `get_note`, `get_decision` | Read one in full |
| `list_workspaces`, `list_projects`, `list_tasks`, `list_decisions` | Browse |
| `create_note`, `create_task` | Write |
| `update_task` | Change status, priority, title or due date |
| `list_areas` | Life areas (Health, Work, Money…) with open-task counts |
| `get_today` | Tasks due or in progress, events, habits, check-in so far, inbox count |
| `log_checkin` | Log mood, energy, sleep, exercise from numbers or free text ("slept 7h, mood 6"); leftovers go to the inbox |
| `add_to_inbox` | Capture items to sort later |
| `get_week_review` | A week's facts plus the saved review (area scores, answers) |

There are no delete tools.

```
Connector URL:  https://<your-domain>/api/mcp/workspace
```

## Pairing with other connectors

Claude can use several connectors in one chat, so EngineerOS doesn't need its own Gmail, Calendar or Slack integrations:

- **Composio** (`https://connect.composio.dev/mcp`): one connector, 1,000+ apps with managed sign-in. "Turn my unread emails into inbox items."
- **Wispr Flow** (`https://api.wisprflow.ai/connect/mcp`): read-only dictation history, meeting notes and calendar. "Add today's meeting action items to my inbox."

A built-in Composio integration (so EngineerOS automations could call other apps without Claude) would need a Composio API key on the server and `@composio/core`; it is not wired up yet.

## Voice

- The mic button (Today, Inbox, check-in) uses the browser's speech recognition, or records and transcribes with Whisper via `/api/ai/transcribe` where the browser has none (`src/hooks/useDictation.ts`).
- Spoken check-ins are parsed without AI by `src/lib/life/checkin-parser.ts`; the same parser backs `log_checkin`.
- System-wide dictation (Wispr Flow, OpenWhispr, macOS/Windows dictation) types into any text box and needs no integration.

## How it fits together

```
Claude ──POST /api/mcp/workspace──▶ 401 + WWW-Authenticate: resource_metadata=…
Claude ──GET /.well-known/oauth-protected-resource/api/mcp/workspace──▶ authorization_servers: [<supabase>/auth/v1]
Claude ──register (DCR), authorize (PKCE)──▶ Supabase Auth
Supabase Auth ──redirect──▶ /oauth/consent?authorization_id=…  (this app; login first if needed)
user clicks Allow ──▶ Supabase issues code ──▶ Claude exchanges it for tokens
Claude ──POST /api/mcp/workspace, Bearer <supabase JWT>──▶ tools run as that user
```

- **Supabase Auth is the authorization server.** Client registration, PKCE, token issue and refresh all happen there. This app never stores tokens or secrets.
- **The app is the resource server.** It checks the bearer token with Supabase (`auth.getUser`, cached for 60 s) and runs every query through a Supabase client that carries that token. Row-level security applies exactly as in the app: users see only workspaces they belong to, and viewers can't write.
- No service-role key is used anywhere in the connector.

Files: `src/lib/mcp/oauth.ts`, `src/lib/mcp/workspace-tools.ts`, `src/lib/mcp/workspace-server.ts`, `src/app/api/mcp/workspace/route.ts`, `src/app/.well-known/*`, `src/app/oauth/consent/page.tsx`, `src/components/oauth/ConsentScreen.tsx`, and `src/components/integrations/ConnectedApps.tsx` (Settings → Integrations, list and revoke).

## One-time setup in Supabase

In the Supabase dashboard for the project:

1. **Authentication → OAuth Server**: turn on the OAuth 2.1 server.
2. Set the **authorization path** to `/oauth/consent`. Supabase sends users to `<Site URL>/oauth/consent?authorization_id=…`, so **Authentication → URL Configuration → Site URL** must be the production domain.
3. Turn on **dynamic client registration**. Claude registers itself; without this, connecting fails.
4. Recommended: switch the project to **asymmetric JWT signing keys** (Settings → JWT Keys), so tokens can be verified without a shared secret.

Then check it:

```bash
curl -s https://<your-domain>/.well-known/oauth-protected-resource/api/mcp/workspace
curl -s https://<your-domain>/.well-known/oauth-authorization-server   # should list Supabase's endpoints
curl -si -X POST https://<your-domain>/api/mcp/workspace -d '{}' | grep -i www-authenticate
```

## Connecting

- **Claude (web, desktop, mobile)**: Settings → Connectors → Add custom connector → paste the connector URL → Connect → sign in → Allow.
- **Claude Code**: `claude mcp add --transport http engineeros https://<your-domain>/api/mcp/workspace`, then `/mcp` → Authenticate.

## Security notes

- The consent screen shows the host the user will return to, because app names are self-declared at registration. It never loads the app's `logo_uri` (any app can register any image, and loading it would let the app track who opens the page).
- Access tokens are normal Supabase user JWTs. A client holding one could call Supabase's REST API directly with the same rights as the user, not only through these tools. If you want connector tokens limited further, add RLS policies that check `auth.jwt() ->> 'client_id'` for the tables you want to protect.
- Revoking in Settings → Integrations stops new tokens at once. An access token already issued keeps working until it expires (Supabase default: 1 hour), and this server may accept it for up to 60 s more from its cache.
- The endpoint shares the per-client rate limiter with `/api/mcp` (in memory, per instance).
