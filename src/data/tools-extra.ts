import type { ToolEntry } from '../types';

export const EXTRA_TOOLS: ToolEntry[] = [
  {
    id: 'duckdb',
    name: 'DuckDB',
    category: 'databases',
    tagline: 'Embedded in-process columnar OLAP SQL engine—the "SQLite for Analytics".',
    tier: 'Industry Standard',
    officialUrl: 'https://duckdb.org/docs/',
    tags: ['olap', 'parquet', 's3', 'analytics', 'embedded', 'sql'],
    mentalModel:
      'Runs vectorized columnar analytics directly inside Python, Node, or CLI processes with zero server setup, querying local or remote Parquet/CSV/JSON files straight from S3/R2.',
    architectureSummary: 'In-process C++ vectorized columnar engine + direct Parquet/Arrow/S3 HTTPFS reader.',
    scalingModel: 'Scales vertically across all local CPU cores & out-of-core disk spill for GB–TB datasets.',
    whenToUse: [
      'Data science pipelines, ETL transformations, and querying Parquet lakes on S3 without spinning up Spark or Snowflake.',
    ],
    gotchas: [
      'Like SQLite, DuckDB files support single-writer concurrency—not meant for multi-user OLTP web transactions.',
    ],
    keyPrimitives: ['Vectorized Execution', 'Zero-Copy Arrow', 'Direct S3 Parquet Queries', 'Out-of-Core Spill'],
    cheatSheetTitle: 'Query Remote S3 Parquet Directly',
    cheatSheetLang: 'sql',
    cheatSheet: `INSTALL httpfs; LOAD httpfs;
SELECT country, count(*) AS orders, sum(amount) AS revenue
FROM read_parquet('s3://data-lake/orders/2026/*.parquet')
GROUP BY country
ORDER BY revenue DESC;`,
    alternatives: [
      { idOrName: 'clickhouse', contrast: 'Always-on multi-user analytics server; DuckDB is embedded per-process.' },
      { idOrName: 'sqlite', contrast: 'Row-oriented embedded OLTP vs DuckDB’s columnar embedded OLAP.' },
    ],
    flashcards: [
      {
        question: 'When should you choose DuckDB over SQLite inside an embedded process?',
        answer: 'Use SQLite for point lookups and transactional row inserts/updates (OLTP). Use DuckDB for analytical aggregations, joins, and scanning Parquet/CSV datasets (OLAP).',
        hint: 'Embedded OLTP vs embedded OLAP.',
      },
    ],
    quiz: {
      scenario: 'You need to aggregate 80 GB of Parquet logs stored in S3 inside a scheduled Python batch job on a 16-core VM without paying for Spark or a warehouse. Which tool fits best?',
      options: [
        'Redis Sorted Sets',
        'DuckDB (`read_parquet` with `httpfs`)',
        'MongoDB',
        'Memcached',
      ],
      correctIndex: 1,
      explanation: 'DuckDB pushes projection/filter predicates into Parquet files over S3 and aggregates across all cores in-process.',
    },
  },
  {
    id: 'prisma-drizzle',
    name: 'Prisma & Drizzle ORM',
    category: 'databases',
    tagline: 'Type-safe TypeScript ORMs & SQL query builders with schema migrations.',
    tier: 'Core Essential',
    officialUrl: 'https://orm.drizzle.team/docs/overview',
    tags: ['orm', 'sql', 'migrations', 'typescript', 'postgres', 'n+1'],
    mentalModel:
      'Prisma defines a declarative `.prisma` schema with ergonomic relation APIs and migration engine. Drizzle mirrors SQL syntax directly in TypeScript (`db.select().from(...)`) with tiny edge bundle size and zero Rust binary engine.',
    architectureSummary: 'Schema-as-code → SQL migrations (`drizzle-kit` / `prisma migrate`) → typed query client.',
    scalingModel: 'Use edge/serverless DB drivers + connection pooling; inspect generated SQL.',
    whenToUse: [
      'TypeScript backends wanting auto-completed DB queries and reproducible schema migrations.',
    ],
    gotchas: [
      'Never run `prisma db push` in production (it can drop columns/data)—always generate & review explicit SQL migrations (`migrate deploy`).',
      'Watch out for silent N+1 queries when looping over ORM relations; check generated SQL logs.',
      'Adding a `NOT NULL` column without a `DEFAULT` fails on non-empty tables.',
    ],
    keyPrimitives: ['Schema Migrations', 'Expand-and-Contract', 'Prepared Statements', 'Edge Bundle Size', 'Relation Joins'],
    cheatSheetTitle: 'Zero-Downtime Migration Rule (Expand & Contract)',
    cheatSheetLang: 'sql',
    cheatSheet: `-- 1. EXPAND: Add nullable column first (no table lock / old app keeps working)
ALTER TABLE users ADD COLUMN display_name TEXT;
-- 2. Backfill in batches & deploy new app reading/writing display_name
-- 3. CONTRACT: Enforce NOT NULL / drop legacy column later`,
    alternatives: [
      { idOrName: 'postgresql', contrast: 'Raw parameterized SQL (`pg` / `postgres.js`) gives maximum query control without ORM abstraction leaks.' },
    ],
    flashcards: [
      {
        question: 'Why does Drizzle often outperform classic Prisma in Cloudflare Workers / AWS Lambda cold starts?',
        answer: 'Drizzle compiles straight to thin SQL strings with zero binary query engine, keeping bundle size tiny (~30KB) and avoiding cold-start engine initialization.',
        hint: 'Thin SQL builder vs binary query engine.',
      },
    ],
    quiz: {
      scenario: 'During a rolling deploy, you rename a column `name -> full_name` in one migration. For 30 seconds, old running app containers crash with `column "name" does not exist`. What pattern prevents this?',
      options: [
        'Run `prisma db push --force-reset`',
        'Expand-and-Contract: add the new column, dual-write/backfill, deploy code, then drop the old column in a later deploy',
        'Disable database backups',
        'Use `SELECT *` everywhere',
      ],
      correctIndex: 1,
      explanation: 'Rolling deploys run old and new code simultaneously. Backward-compatible expand-and-contract migrations prevent downtime.',
    },
  },
  {
    id: 'helm',
    name: 'Helm',
    category: 'containers',
    tagline: 'Kubernetes package manager templating reusable Charts, Values, and release rollbacks.',
    tier: 'Industry Standard',
    officialUrl: 'https://helm.sh/docs/',
    tags: ['kubernetes', 'charts', 'yaml', 'templating', 'releases'],
    mentalModel:
      'Bundles parameterized Kubernetes manifests into versioned **Charts** configured per environment via `values.yaml` overrides, tracking release revisions inside the cluster for `helm rollback`.',
    architectureSummary: 'Chart (Templates + Chart.yaml) + `values-prod.yaml` → Rendered K8s Manifests → Revision Secret.',
    scalingModel: 'Shares standard microservice templates across dozens of teams/apps.',
    whenToUse: [
      'Installing off-the-shelf K8s software (ingress-nginx, cert-manager, Prometheus) or sharing parameterized internal service charts.',
    ],
    gotchas: [
      'Helm `--atomic` automatically rolls back a failed upgrade instead of leaving half-broken Pods.',
      'Over-templated Go-template YAML gets unreadable fast; use `helm template` in CI to inspect exact rendered output.',
    ],
    keyPrimitives: ['Charts & Values', 'helm upgrade --install', 'helm rollback', 'helm template (Dry Inspect)', 'Chart Hooks'],
    cheatSheetTitle: 'Safe Idempotent Helm Upgrade',
    cheatSheetLang: 'bash',
    cheatSheet: `helm upgrade --install api ./charts/service \\
  --namespace prod --create-namespace \\
  -f values-prod.yaml \\
  --set image.tag=$GIT_SHA \\
  --atomic --timeout 5m`,
    alternatives: [
      { idOrName: 'argocd', contrast: 'Often pairs with Helm—Argo CD renders Helm charts continuously from Git.' },
    ],
    flashcards: [
      {
        question: 'What does passing `--atomic` to `helm upgrade --install` guarantee?',
        answer: 'If pods fail readiness checks or the upgrade times out, Helm automatically rolls the release back to the previous healthy revision.',
        hint: 'Automatic rollback on failed deploy.',
      },
    ],
    quiz: {
      scenario: 'Before applying a complex Helm chart change to production, you want to verify the exact Kubernetes YAML manifests that will be generated locally in CI. Which command do you run?',
      options: [
        'helm delete --dry',
        'helm template my-release ./chart -f values-prod.yaml',
        'kubectl exec --template',
        'docker compose config',
      ],
      correctIndex: 1,
      explanation: '`helm template` renders all templates locally to stdout without touching a cluster.',
    },
  },
  {
    id: 'gitlab-cicd',
    name: 'GitLab CI/CD',
    category: 'devops',
    tagline: 'Integrated Git + Pipeline stages + Container Registry + Environments in `.gitlab-ci.yml`.',
    tier: 'Industry Standard',
    officialUrl: 'https://docs.gitlab.com/ee/ci/',
    tags: ['ci-cd', 'pipelines', 'runners', 'devsecops', 'yaml'],
    mentalModel:
      'Executes stage-ordered DAG pipelines (`build` → `test` → `deploy`) defined in `.gitlab-ci.yml` on shared or self-hosted GitLab Runners, passing artifacts between stages.',
    architectureSummary: '`.gitlab-ci.yml` Stages/DAG (`needs:`) → Runners (Docker/K8s executors) → Built-in Registry.',
    scalingModel: 'Autoscaling K8s/Docker runners + `needs:` DAG execution to bypass rigid stage barriers.',
    whenToUse: [
      'Organizations running self-hosted GitLab or wanting source control, registry, and security scanning in one platform.',
    ],
    gotchas: [
      'Use `needs:` selectively to run independent jobs (lint, unit tests, container build) in parallel instead of waiting for whole stages.',
      'Mark production deploy jobs `when: manual` or protect environments so only protected `main` branch tags access prod variables.',
    ],
    keyPrimitives: ['.gitlab-ci.yml', 'Stages vs DAG (needs)', 'Protected Variables', 'Artifacts & Cache', 'Runners'],
    cheatSheetTitle: 'DAG-Accelerated GitLab Pipeline',
    cheatSheetLang: 'yaml',
    cheatSheet: `stages: [build, test, deploy]
unit_tests:
  stage: test
  needs: [] # Starts immediately without waiting for build stage!
  script: [npm ci, npm test]
deploy_prod:
  stage: deploy
  rules: [{ if: '$CI_COMMIT_BRANCH == "main"', when: manual }]
  script: ["./deploy.sh"]`,
    alternatives: [
      { idOrName: 'github-actions', contrast: 'Marketplace-driven GitHub workflows with OIDC federation.' },
    ],
    flashcards: [
      {
        question: 'What is the difference between `cache` and `artifacts` in GitLab CI/CD?',
        answer: '`cache` speeds up repeated jobs across pipelines (e.g. `node_modules`), best-effort only. `artifacts` reliably pass build outputs (e.g. `dist/`, test reports) from one job to downstream jobs in the same pipeline.',
        hint: 'Cross-pipeline speedup vs intra-pipeline build output.',
      },
    ],
    quiz: {
      scenario: 'Your `lint` job in stage `test` waits 6 minutes for an unrelated Docker build in stage `build` to finish. Which `.gitlab-ci.yml` keyword lets `lint` start immediately?',
      options: [
        'allow_failure: true',
        '`needs: []` (enabling DAG execution)',
        'interruptible: false',
        'artifacts: expire_in',
      ],
      correctIndex: 1,
      explanation: '`needs: []` creates a Directed Acyclic Graph dependency, letting the job start right away without waiting for prior stages.',
    },
  },
  {
    id: 'tailwind-css',
    name: 'Tailwind CSS',
    category: 'runtime',
    tagline: 'Utility-first CSS compiler generating minimal dead-code-eliminated stylesheets.',
    tier: 'Core Essential',
    officialUrl: 'https://tailwindcss.com/docs',
    tags: ['css', 'design-tokens', 'utilities', 'responsive', 'dark-mode'],
    mentalModel:
      'Scans source files at build time and emits *only* the exact atomic utility CSS classes referenced—keeping production CSS tiny (~10KB gzipped) while constraining spacing/colors to design tokens (`@theme` in v4).',
    architectureSummary: 'Static source scanner → Zero-runtime atomic CSS sheet + CSS custom property tokens.',
    scalingModel: 'CSS file size plateaus even as apps grow to hundreds of screens.',
    whenToUse: [
      'Component-driven UIs (React/Vue/Svelte) needing fast iteration and consistent design tokens.',
    ],
    gotchas: [
      'Never construct dynamic class names with string interpolation (`bg-${color}-500`)—the static scanner won’t detect them! Map full class strings instead.',
      'Prefer native CSS features (`color-scheme`, `:has()`, container queries `@container`) rather than fighting CSS specificity.',
    ],
    keyPrimitives: ['Static Class Scanning', '@theme Tokens (v4)', 'Responsive Prefixes', 'Zero Runtime CSS', 'Design System Constraints'],
    cheatSheetTitle: 'Safe Dynamic Class Mapping',
    cheatSheetLang: 'typescript',
    cheatSheet: `// BAD: Tailwind scanner misses \`bg-\${tone}-500\`
// GOOD: Full static class strings in lookup map
const BADGE_TONES = {
  ok: 'bg-emerald-500/15 text-emerald-700',
  warn: 'bg-amber-500/15 text-amber-700',
} as const;`,
    alternatives: [
      { idOrName: 'vite', contrast: 'First-class Tailwind v4 Vite plugin (`@tailwindcss/vite`) compiles in milliseconds.' },
    ],
    flashcards: [
      {
        question: 'Why does `className={`text-${color}-600`}` break in production Tailwind builds?',
        answer: 'Tailwind statically scans source text for complete class tokens at build time without executing JS. Dynamic string concatenation hides the full class name from the scanner, so the CSS rule is never generated.',
        hint: 'Static build-time text scanning.',
      },
    ],
    quiz: {
      scenario: 'Your button works in a demo when `bg-blue-600` is hardcoded elsewhere, then loses its background when you refactor to `bg-${variant}-600`. Why?',
      options: [
        'Browsers block hyphenated CSS classes',
        'Tailwind’s static content scanner only emits full literal class names found in source files',
        'CSS variables cannot hold hex colors',
        'Vite strips template literals',
      ],
      correctIndex: 1,
      explanation: 'Always keep full utility class names intact in source code (e.g., via object maps) so Tailwind emits them.',
    },
  },
  {
    id: 'playwright-vitest',
    name: 'Playwright & Vitest (Testing Stack)',
    category: 'runtime',
    tagline: 'Fast Vite-native unit testing (Vitest) and cross-browser E2E automation (Playwright).',
    tier: 'Core Essential',
    officialUrl: 'https://playwright.dev/docs/intro',
    tags: ['testing', 'e2e', 'unit-test', 'ci', 'accessibility', 'flakiness'],
    mentalModel:
      'Vitest reuses Vite’s transform pipeline for instant unit/integration tests. Playwright drives real headless Chromium/Firefox/WebKit browsers out-of-process with auto-waiting locators and trace recordings.',
    architectureSummary: 'Testing Pyramid: Many fast Vitest unit tests → Integration API tests → Critical Playwright E2E flows.',
    scalingModel: 'Shard Playwright specs across parallel CI runners (`--shard=1/4`) with trace-on-retry.',
    whenToUse: [
      'Verifying business logic (Vitest) and critical user journeys like auth, checkout, and accessibility (Playwright).',
    ],
    gotchas: [
      'Never use arbitrary `waitForTimeout(2000)` sleeps—use Playwright’s web-first auto-retrying assertions (`await expect(locator).toBeVisible()`).',
      'Locate elements by user-facing accessible roles (`getByRole("button", { name: "Save" })`), NOT brittle CSS/XPath selectors.',
    ],
    keyPrimitives: ['getByRole() Locators', 'Auto-Retrying Assertions', 'Trace Viewer', 'Test Sharding', 'Testing Pyramid'],
    cheatSheetTitle: 'Flake-Free Playwright Accessibility Locator',
    cheatSheetLang: 'typescript',
    cheatSheet: `test('user can bookmark a tool', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: /search tools/i }).fill('Redis');
  await page.getByRole('button', { name: /bookmark redis/i }).click();
  await expect(page.getByRole('button', { name: /bookmarked redis/i })).toBeVisible();
});`,
    alternatives: [
      { idOrName: 'github-actions', contrast: 'Run Vitest + sharded Playwright E2E on every PR.' },
    ],
    flashcards: [
      {
        question: 'Why does Playwright recommend `page.getByRole(...)` over `.card > div:nth-child(2) > button`?',
        answer: 'Role-based locators resist layout/CSS refactors AND implicitly verify that your UI actually exposes proper semantic roles and accessible names to screen readers.',
        hint: 'Resilience + built-in accessibility check.',
      },
    ],
    quiz: {
      scenario: 'Your Playwright CI test randomly fails 10% of the time with `Element not found` right after clicking Submit, so someone adds `await page.waitForTimeout(3000)`. What is the proper fix?',
      options: [
        'Increase `waitForTimeout` to 15000ms',
        'Use web-first auto-retrying assertions like `await expect(page.getByRole(...)).toBeVisible()` instead of fixed sleeps',
        'Disable JavaScript in headless Chromium',
        'Run all E2E tests on production directly',
      ],
      correctIndex: 1,
      explanation: 'Hardcoded sleeps slow tests down and still flake on slow CI machines. Web-first assertions poll cleanly until the condition holds or timeout expires.',
    },
  },
];
