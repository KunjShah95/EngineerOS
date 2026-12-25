# From EngineerOS to a personal Life OS

Status: proposal, for discussion. Nothing here is built yet.

## The idea in one line

One private place where everything you do day to day gets captured, planned, done and looked back on, for work and for the rest of life. Claude can read and act on it through the connector we already ship.

## What the research says works

Sources: Tiago Forte's PARA method (fortelabs.com), GTD's Capture, Clarify, Organize, Reflect, Engage, and write-ups of self-built life OS apps (sebasab.com, Discy, Xenith, Eren Yangil, a dev.to self-hosted build, myOS). It also covers quantified-self tools: Exist.io, Aurboda, QS Ledger and Lomnia.

1. **A life OS is a loop, not a feature list.** Every successful build organises around *Capture → Process → Plan → Do → Review*. One builder's rule: if a feature doesn't fit a step in the loop, it doesn't ship.
2. **Areas are the backbone.** PARA's *Areas of responsibility* (Health, Money, Home, Work, Relationships…) are what keep things from falling through gaps. Projects, goals, habits, notes and money all hang off an area. Xenith fixes eight: Health, Mind, Relationships, Work, Finances, Learning, Rest, Purpose.
3. **Keep goals, projects, tasks and habits distinct.** A goal is an outcome. A project is several actions. A task is one action. A habit repeats. Treating everything as a task is the most common failure.
4. **Record evidence, not everything.** Track only what could change a decision. A pooled analysis of 138 studies found progress monitoring raises goal attainment (d≈0.40), most when progress is written down where you see it again.
5. **Review is what makes it an OS.** That means a daily reset and a 20–30 minute weekly review that ends in changes: archive goals, move habits, drop metrics. Add monthly and quarterly reviews on top. Without review, a system turns into "a museum of old intentions".
6. **The hook is connected data.** Exist and Aurboda earn their place by putting sleep, mood, steps, money and work on one timeline and finding correlations ("what makes my good days?"). Aurboda's main pitch is letting Claude query your whole life over MCP. **We already have that connector.**
7. **Privacy is a feature.** Journals and health data are the most sensitive things people keep, so several builds encrypt the journal or add a vault.

## What EngineerOS already has

| Loop step | Already built | Gap |
| --- | --- | --- |
| Capture | Quick capture, voice notes, saved links, GitHub import | One **Inbox** to process captures into task / note / event / delete |
| Plan | Tasks (now with type, assignee, labels, files), projects, goals, calendar, time blocks | **Life Areas** above projects/goals; **recurring tasks/routines**; a **Today** view |
| Do | Kanban, Pomodoro, focus mode, habits | Habits not linked to goals/areas |
| Evidence | Time tracking, habit streaks | **Daily check-in** (mood, energy, sleep), health log, **money** |
| Review | Daily journal (goals, wins, problems, tomorrow) | **Weekly / monthly / quarterly review** with area scores |
| Knowledge | Notes, backlinks, graph, decisions, reading list, PDF chat, RAG assistant | Fine as is; file it under Areas |
| People | Contacts | Last contacted, birthdays, "reach out" reminders |
| AI | Assistant, semantic search, Claude connector (MCP) | Extend MCP tools to life data; weekly AI digest |

Roughly 60% of a life OS is already here. The work is mostly **structure** (areas, inbox, review) plus **three new domains** (money, health/check-ins, people).

## Proposed shape

### Navigation (sidebar)

- **Today:** agenda, today's tasks and habits, check-in, focus timer
- **Inbox:** everything captured and not yet processed
- **Plan:** Tasks, Calendar, Projects, Goals
- **Life:** Areas, Health, Money, People, Habits, Journal
- **Knowledge:** Notes, Reading, Decisions, Graph
- **Review:** weekly / monthly / quarterly
- Engineering tools (Code, Snippets, Architecture, PR notes) become an optional **"Engineering" area pack**. They stay in the app, so the developer audience isn't lost.

### Data model additions (Supabase, all RLS-scoped like today)

| Table | Purpose |
| --- | --- |
| `life_areas` | name, icon, colour, position, archived. Seeded with 8 defaults, editable |
| `area_id` on projects, goals, habits, tasks, notes, transactions | One nullable FK each, so everything rolls up by area |
| `metrics` + `metric_entries` | Generic time series (Exist-style): mood 1–9, energy, sleep hours, weight, water, any custom metric. One table serves the check-in, health and correlations |
| `recurrences` | RRULE on tasks for routines ("every Monday", "1st of month") |
| `reviews` | period (week/month/quarter), start date, answers JSON, area scores, decisions made |
| `accounts`, `transactions`, `budgets`, `recurring_bills` | Money: manual entry + CSV import with column mapping; bills derived from rules, never cron-duplicated |
| `contacts` (extend) | last_contacted_at, birthday, cadence_days → "reach out" nudges |
| `journal` privacy | Client-side encryption for journal entries (opt-in), so even the server can't read them |

### What makes it feel like an OS

- **Daily reset (2 min):** process the inbox, pick 3 tasks, log mood/energy/sleep.
- **Weekly review (guided, ~20 min):** one question per area, score 1–10, then flag stale projects, habits that keep failing, and goals with no next action. It ends with explicit changes.
- **Insights:** a weekly digest plus simple correlations ("on days you slept 7h+, you finished 40% more tasks"), computed in SQL over `metric_entries`, habits, tasks and time logs.
- **Claude everywhere:** add MCP tools such as `log_metric`, `add_transaction`, `get_week_summary`, `start_review`. Then "Claude, log 7h sleep and energy 6" or "how did my week go?" works from claude.ai.

## Phased plan

| Phase | Scope | Outcome |
| --- | --- | --- |
| **1. Structure** (~1 wk) | Life Areas + area_id everywhere, Inbox processing, Today view, sidebar regroup | The app reads as a life system, not an engineering tool |
| **2. The loop** (~1 wk) | Daily check-in (metrics), recurring tasks, guided weekly review with area scores | The habit that keeps people coming back |
| **3. Money** (~1–2 wk) | Accounts, transactions, CSV import, budgets, recurring bills, monthly view | The biggest missing life domain |
| **4. Health & people** (~1 wk) | Health log on metrics (workouts, weight, meds), contact cadence + birthdays | Rest of the daily-life surface |
| **5. Insights & AI** (~1 wk) | Correlations, weekly digest email, life-data MCP tools | The "it knows my life" moment |
| **6. Integrations** (ongoing) | Google Calendar two-way sync, Apple Health / Health Connect import, bank CSV presets | Less manual entry |

Each phase ships on its own and keeps the app working. Phase 1 is small migrations plus UI, with no data loss: existing items just have no area until assigned.

## Decisions needed before building

1. **Audience:** personal life OS for everyone, with engineering as one area pack, or stay engineer-first with life features added? This drives naming, the landing page and pricing.
2. **Name:** keep "EngineerOS", or rebrand for the wider audience?
3. **Workspaces:** life data is private, so is the personal workspace always private while teams share work workspaces? (The current tenancy model supports this.)
4. **First domain after the loop:** Money or Health?
5. **Journal encryption:** opt-in client-side encryption means the AI assistant can't read encrypted entries. Is that acceptable?
