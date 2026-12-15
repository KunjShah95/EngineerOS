/**
 * FAQ copy, shared by the accordion and the FAQPage JSON-LD so the two can't
 * drift. Ordered by the objection a visitor has first.
 */
export const FAQS = [
  {
    q: "What does EngineerOS actually do?",
    a: "It is a workspace for engineering work: notes, tasks, projects and daily notes that link to each other. On top of that it captures decisions. Merged PRs and pasted chat threads become decision records, related decisions show up while you write a new task, and you can ask questions about your work and get answers that cite the exact note, PR or task.",
  },
  {
    q: "How is this different from Notion or Obsidian with an AI plugin?",
    a: "Those store documents. EngineerOS stores decisions as structured records (decision, context, rejected alternatives, trade-offs, when to revisit), links them to the tasks and PRs they came from, and flags when a newer decision contradicts an older one. Every assistant answer shows its retrieved sources and scores, and you can ask what your notes said on a past date.",
  },
  {
    q: "Do I need an AI key?",
    a: "No. Without one, search uses local keyword ranking and the assistant gives extractive answers; nothing is invented. With your own key from any of nine providers (OpenAI, Anthropic, Gemini, Mistral, Groq, Cohere, Hugging Face, NVIDIA NIM or OpenRouter) you get semantic search, decision records and the full assistant, and the plan's assistant limit no longer applies.",
  },
  {
    q: "Where does my data live?",
    a: "In a Supabase (Postgres) project, protected by row-level security, so a member sees their workspace and nothing else. You can export at any time, or self-host EngineerOS against your own Supabase project; an instance without billing configured enforces no limits.",
  },
  {
    q: "How does GitHub capture work?",
    a: "Link a repository to a project and turn on “Capture merged PRs as notes”. Each merged PR becomes a searchable note with links to the tasks it closes, and its decision is extracted into a record. If you are a repo admin the webhook is registered for you. Imported issues stay in sync as they are edited, closed or reopened.",
  },
  {
    q: "Is it free?",
    a: "Yes for one person: unlimited notes, tasks, projects and daily notes, semantic search and the knowledge graph. Pro adds more workspaces and collaborators; Team gives a small team one shared memory with 25 seats and SSO. Every lesson, the knowledge map and the MCP server are free on every plan, without an account.",
  },
  {
    q: "Can I cancel or leave?",
    a: "Yes. Plans are billed monthly or yearly, and your notes are markdown in a Postgres database you can export from at any time.",
  },
];
