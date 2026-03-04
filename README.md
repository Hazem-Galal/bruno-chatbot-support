# Bruno-chatbot Support 🤖

An AI-powered customer support chatbot built with **Nuxt 3**, **TypeScript**, and the **OpenAI API**. Bruno streams responses in real time, renders them as Markdown, maintains full conversation history, and can escalate to a human support ticket.

---

## ✨ Features

- **Streaming AI responses** — token-by-token via Server-Sent Events (SSE), no waiting for full replies
- **Markdown rendering** — bold, lists, code blocks, tables, headings all styled in the chat bubble
- **RAG-lite knowledge base** — keyword-scored retrieval from `data/knowledge.md` injected into every prompt
- **Chat history** — full multi-turn conversation context sent to the model on every message
- **Stop / Regenerate / Copy** — UX controls on every assistant message
- **Ticket escalation** — auto-detects frustration/escalation keywords and offers a support ticket form
- **localStorage persistence** — sessions survive page refresh via Pinia + VueUse
- **Mobile + desktop responsive** — full-screen on mobile, centered card on desktop
- **Server-side API key** — OpenAI key never exposed to the browser
- **Rate limiting** — 20 requests per IP per 60 seconds
- **Input validation** — Zod schemas on both client and server

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Nuxt 4](https://nuxt.com) (Vue 3, Vite, Nitro) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS + CSS custom property token system |
| State | Pinia + `@vueuse/core` `useLocalStorage` |
| AI | OpenAI `gpt-4-turbo` via `openai` SDK |
| Streaming | H3 `ReadableStream` → SSE → `fetch` reader |
| Validation | Zod |
| Markdown | `markdown-it` |

---

## 📁 Project Structure

```
prono-support/
├── app/
│   ├── app.vue                  # Main shell: start screen + chat UI
│   ├── assets/css/main.css      # Design token system (6 theme variants) + .md-body styles
│   ├── components/
│   │   ├── ChatComposer.vue     # Textarea + send button
│   │   ├── ThemeSwitcher.vue    # Ocean / Sunset / Forest × light / dark
│   │   └── TicketModal.vue      # Support ticket escalation form
│   ├── composables/
│   │   ├── useChat.ts           # Streaming fetch, stop/regenerate/copy logic
│   │   └── useTheme.ts          # Theme switching
│   ├── stores/
│   │   └── chat.ts              # Pinia store — sessions, messages, tickets
│   └── types/
│       └── index.ts             # TypeScript interfaces
├── data/
│   └── knowledge.md             # Support knowledge base (Bruno-chatbot branded)
├── public/
│   ├── bg.svg                   # Background image
│   └── bruno.svg                # Bruno avatar
├── server/
│   ├── api/
│   │   ├── chat.post.ts         # POST /api/chat — streaming SSE endpoint
│   │   └── ticket.post.ts       # POST /api/ticket — ticket creation
│   └── utils/
│       ├── kb.ts                # KB loader + keyword retrieval (RAG-lite)
│       ├── openai.ts            # OpenAI client singleton
│       ├── rateLimit.ts         # In-memory rate limiter
│       └── schemas.ts           # Zod request schemas
├── .env                         # Local env vars (never committed)
├── .env.example                 # Template for required env vars
├── nuxt.config.ts               # Nuxt config (SSR disabled, modules, runtimeConfig)
└── tailwind.config.ts           # Tailwind config with CSS-variable token mappings
```

---

## 🚀 Getting Started

### 1. Install dependencies

```bash
cd prono-support
npm install
```

### 2. Set your OpenAI API key

Copy the example env file and add your key:

```bash
cp .env.example .env
```

Edit `.env`:

```env
OPENAI_API_KEY=sk-proj-your-key-here
OPENAI_MODEL=gpt-4-turbo
```

> ⚠️ OpenAI project keys must include the `sk-` prefix: `sk-proj-...`, not just `proj-...`

Get your key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys).

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 🧠 How the Knowledge Base Works

Bruno uses a **RAG-lite** (Retrieval-Augmented Generation) approach — no vector database required:

1. `data/knowledge.md` is split into sections on every `##` heading at server startup
2. Each user message is tokenized and scored against every KB section using TF-style keyword matching (with title-match bonus)
3. The top 3 highest-scoring sections are injected into the system prompt as context
4. The model only answers from that context — it won't invent policies

**Limitation:** matching is keyword-based, not semantic. "broken item" won't match a section titled "defective products". To upgrade to true semantic search, replace `server/utils/kb.ts` with OpenAI `text-embedding-3-small` embeddings + cosine similarity.

---

## 🔒 Security

- `OPENAI_API_KEY` lives in `runtimeConfig` (Nitro server-only) — never bundled into the client JS
- All API inputs validated with Zod before reaching OpenAI
- Rate limited to 20 requests / IP / 60s on `POST /api/chat`
- `html: false` in `markdown-it` config prevents XSS via injected HTML

---

## 📦 Build for Production

```bash
npm run build
npm run preview
```

---

## 🌐 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | ✅ | Your OpenAI API key (`sk-proj-...`) |
| `OPENAI_MODEL` | ✅ | Model name e.g. `gpt-4-turbo` |

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
