# StackRecall — Developer Tools & Architecture Revision Hub

An interactive, local-first web application to revise **Databases, API Integrations, Hosting/Cloud, Containers & IaC, CI/CD & Observability, Auth & Security, Queues & Caching, Runtimes/Frameworks, and AI/LLM Integrations**.

## Features

- **Curated World Tools Catalog**: Covers major real-world tools (PostgreSQL, MySQL, SQLite, MongoDB, Redis, DynamoDB, Supabase, Firestore, Neon, ClickHouse, DuckDB, Elasticsearch, Pinecone, REST/OpenAPI, GraphQL, gRPC, WebSockets, SSE, Webhooks, tRPC, Stripe, Twilio/Resend, AWS, GCP, Azure, Vercel, Netlify, Cloudflare Workers/R2, Fly.io, Railway/Render, Firebase Hosting, Docker, Compose, Kubernetes, Helm, Terraform/OpenTofu, Ansible, Nginx/Caddy, Git/GitHub, GitHub Actions, GitLab CI/CD, Argo CD, OpenTelemetry/Prometheus/Grafana, Sentry, JWT, OAuth 2.0/OIDC, Auth0/Clerk, TLS/CORS/CSP, Vault, Kafka, RabbitMQ, SQS/BullMQ, Algolia/Meilisearch/CDNs, Node.js/Bun, TypeScript, React/Next.js, Vite, Tailwind CSS, Playwright/Vitest, Gemini API, OpenAI API, Ollama/Hugging Face).
- **Deep-Dive Revision Cards**: Mental models, architecture & scaling summaries, when-to-use guidelines, production gotchas, copy-ready snippets, personal notes, and inline mini-quizzes.
- **Active Recall Flashcards**: Prioritizes `Need Review` and `Unseen` cards first with `Space` flip shortcut and self-rating.
- **Scenario Quizzes**: 10-question randomized rounds of real-world debugging and architecture trade-off scenarios; missed items automatically flag for review.
- **Side-by-Side Comparison Matrix**: Compare any two tools across mental model, architecture, scaling, use cases, and gotchas (with one-click curated presets).
- **Extensible & Local-First**: Add custom tool cards, save personal notes, and export/import progress as JSON for version control.

## Commands

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run Node native TypeScript unit tests
npm run build    # Typecheck (tsc --noEmit) + production Vite build
```

## Deploying to Vercel

This project includes a preconfigured [`vercel.json`](vercel.json) for Vite static hosting (`dist/`), immutable `/assets/*` caching, security headers, and SPA rewrites.

- **GitHub Integration (Recommended)**: Push this repository to GitHub (`origin`) and import it at [vercel.com/new](https://vercel.com/new) — every push to `master`/`main` deploys automatically and PRs get preview URLs.
- **CLI Deploy**: Run `npx vercel login` once, then `npx vercel --prod`.

## Extending the Catalog

Built-in tools live in `src/data/` grouped by domain (`tools-databases.ts`, `tools-apis.ts`, `tools-hosting.ts`, `tools-infra.ts`, `tools-devops.ts`, `tools-runtime-ai.ts`, `tools-extra.ts`). Add new `ToolEntry` items following `src/types.ts` and run `npm test` to validate schema integrity.
