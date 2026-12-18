import type { ToolEntry } from '../types';

export const DEVOPS_SECURITY_MESSAGING_TOOLS: ToolEntry[] = [
  {
    id: 'git-github',
    name: 'Git & GitHub Workflows',
    category: 'devops',
    tagline: 'Distributed DAG version control, branching strategies, PR reviews, and protected branches.',
    tier: 'Core Essential',
    officialUrl: 'https://git-scm.com/doc',
    tags: ['git', 'github', 'rebase', 'merge', 'bisect', 'worktree'],
    mentalModel:
      'Stores content-addressed snapshots (blobs, trees, commits) in a directed acyclic graph (DAG) where branches are lightweight movable 40-char SHA pointers.',
    architectureSummary: 'Working Tree → Staging Index → Local Object Store (.git) → Remote Refs.',
    scalingModel: 'Trunk-based development with short-lived PRs, shallow clones, and Git Worktrees.',
    whenToUse: [
      'Every software repository—from solo tracking to multi-team protected release pipelines.',
    ],
    gotchas: [
      'Never `git push --force` to shared `main`; use `--force-with-lease` on personal feature branches.',
      'Rewriting pushed history changes commit SHAs and breaks teammates’ branches.',
      'Removing a committed secret in a new commit leaves it in Git history—rotate the secret and scrub with `git filter-repo`.',
    ],
    keyPrimitives: ['rebase vs merge', '--force-with-lease', 'git bisect', 'git worktree', 'reflog (Undo Recovery)'],
    cheatSheetTitle: 'Essential Recovery & History Commands',
    cheatSheetLang: 'bash',
    cheatSheet: `# Recover lost commits after a bad reset/rebase
git reflog

# Binary-search which commit broke a test
git bisect start && git bisect bad && git bisect good v1.2.0

# Safely force-push a rebased personal feature branch
git push --force-with-lease`,
    alternatives: [
      { idOrName: 'github-actions', contrast: 'Automates tests, builds, and deploys triggered by Git refs/PRs.' },
    ],
    flashcards: [
      {
        question: 'Why is `git push --force-with-lease` safer than `git push --force`?',
        answer: '`--force-with-lease` refuses to overwrite the remote branch if someone else pushed new commits you haven’t fetched yet, preventing accidental clobbering.',
        hint: 'Remote ref freshness check.',
      },
    ],
    quiz: {
      scenario: 'You accidentally ran `git reset --hard HEAD~3` and lost three local commits that weren’t pushed yet. How can you recover them?',
      options: [
        'They are permanently gone from disk immediately',
        'Run `git reflog` to find the previous commit SHA and `git reset --hard <sha>` or `git checkout -b rescue <sha>`',
        'Run `git pull --rebase`',
        'Delete `.git/HEAD`',
      ],
      correctIndex: 1,
      explanation: 'Git keeps unreachable commit objects for weeks and logs every HEAD movement in `git reflog`.',
    },
  },
  {
    id: 'github-actions',
    name: 'GitHub Actions',
    category: 'devops',
    tagline: 'Event-driven CI/CD pipelines natively integrated with GitHub PRs and OIDC.',
    tier: 'Core Essential',
    officialUrl: 'https://docs.github.com/actions',
    tags: ['ci-cd', 'workflows', 'oidc', 'caching', 'runners'],
    mentalModel:
      'Triggers isolated VM/container job workflows on Git events (`push`, `pull_request`), authenticating to AWS/GCP/Azure passwordlessly via short-lived OIDC tokens instead of static secrets.',
    architectureSummary: 'Workflow YAML → Jobs (Matrix/Runners) → Steps/Actions + Artifacts + OIDC Federation.',
    scalingModel: 'Parallel matrix jobs, dependency caching (`actions/cache`), self-hosted runners.',
    whenToUse: [
      'Automated linting, test suites, Docker builds, and zero-secret OIDC cloud deployments.',
    ],
    gotchas: [
      'Pin third-party actions to full commit SHAs (`@a81bbbf...`), not mutable tags (`@v4`), to stop supply-chain attacks.',
      'Be careful with `pull_request_target`—it runs with write tokens/secrets against untrusted fork PR code if you check out the PR head!',
      'Set `concurrency:` with `cancel-in-progress: true` on PRs so rapid pushes don’t waste runner minutes.',
    ],
    keyPrimitives: ['Workflow Triggers', 'Matrix Strategy', 'OIDC Cloud Auth', 'Concurrency Groups', 'SHA Pinning'],
    cheatSheetTitle: 'Safe PR CI + OIDC Deploy Snippet',
    cheatSheetLang: 'yaml',
    cheatSheet: `concurrency:
  group: \${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true

permissions:
  id-token: write # For keyless AWS/GCP OIDC auth
  contents: read`,
    alternatives: [
      { idOrName: 'gitlab-cicd', contrast: 'All-in-one DevSecOps platform with built-in container registry and runner auto-scaling.' },
      { idOrName: 'argocd', contrast: 'Pull-based GitOps reconciler inside Kubernetes rather than push-based CI scripts.' },
    ],
    flashcards: [
      {
        question: 'Why does GitHub Actions OIDC (`id-token: write`) beat storing AWS_ACCESS_KEY_ID in repository secrets?',
        answer: 'OIDC mints short-lived, workflow-scoped credentials per run directly from AWS/GCP STS—no long-lived static keys exist to leak or rotate.',
        hint: 'Short-lived federated tokens vs static keys.',
      },
    ],
    quiz: {
      scenario: 'A public open-source repo uses `on: pull_request_target`, checks out the fork’s PR branch (`ref: ${{ github.event.pull_request.head.sha }}`), and runs `npm test`. What critical security vulnerability was introduced?',
      options: [
        'Tests run 10% slower',
        'Fork PRs run untrusted code inside a privileged workflow context that has access to repository secrets and write tokens',
        'OIDC tokens become permanently cached in npm',
        'Matrix builds fail on Ubuntu',
      ],
      correctIndex: 1,
      explanation: '`pull_request_target` runs in the base repo’s privileged context. Checking out and executing untrusted fork code leaks secrets. Use standard `pull_request` instead.',
    },
  },
  {
    id: 'argocd',
    name: 'Argo CD (GitOps)',
    category: 'devops',
    tagline: 'Declarative GitOps continuous delivery controller running inside Kubernetes.',
    tier: 'Specialized',
    officialUrl: 'https://argo-cd.readthedocs.io/',
    tags: ['gitops', 'kubernetes', 'cd', 'reconciliation', 'helm'],
    mentalModel:
      'Pull-based delivery: instead of CI pushing `kubectl apply` from outside with cluster-admin creds, Argo CD lives *inside* the cluster, watches a Git config repo, and continuously syncs live K8s state to match Git.',
    architectureSummary: 'In-cluster GitOps agent polling Git manifests/Helm/Kustomize → Kubernetes API.',
    scalingModel: 'ApplicationSets manage hundreds of clusters/namespaces from one control plane.',
    whenToUse: [
      'Kubernetes production delivery needing auditable Git history, drift healing, and no external cluster-admin CI credentials.',
    ],
    gotchas: [
      'Never let CI update image tags directly in the same app repo without `[skip ci]` or a separate config repo—infinite build loops!',
      'Auto-prune deletes live resources removed from Git; use sync waves and finalizers carefully.',
    ],
    keyPrimitives: ['Pull-Based GitOps', 'Application CRD', 'Drift Self-Healing', 'Sync Waves', 'ApplicationSet'],
    cheatSheetTitle: 'Argo CD Application Manifest',
    cheatSheetLang: 'yaml',
    cheatSheet: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata: { name: payments-prod, namespace: argocd }
spec:
  source:
    repoURL: https://github.com/org/k8s-gitops
    path: apps/payments/prod
  destination:
    server: https://kubernetes.default.svc
    namespace: payments
  syncPolicy:
    automated: { prune: true, selfHeal: true }`,
    alternatives: [
      { idOrName: 'github-actions', contrast: 'Push-based CI/CD pipeline; pair CI (GitHub Actions builds image) with CD (Argo CD deploys).' },
    ],
    flashcards: [
      {
        question: 'Why is pull-based GitOps (Argo CD) more secure than push-based `kubectl apply` from CI?',
        answer: 'External CI runners never need network access or cluster-admin kubeconfig credentials to production clusters; the in-cluster agent only pulls signed Git manifests.',
        hint: 'No inbound cluster credentials in CI.',
      },
    ],
    quiz: {
      scenario: 'Someone manually runs `kubectl scale deployment api --replicas=1` in production, bypassing Git. With Argo CD `selfHeal: true`, what happens?',
      options: [
        'Argo CD commits the change back to Git',
        'Argo CD detects drift from the Git manifest and reverts replicas back to the Git-declared count',
        'The cluster shuts down',
        'Helm deletes the namespace',
      ],
      correctIndex: 1,
      explanation: 'Git is the single source of truth; `selfHeal: true` automatically reconciles manual cluster drift back to Git state.',
    },
  },
  {
    id: 'prometheus-grafana-otel',
    name: 'OpenTelemetry, Prometheus & Grafana',
    category: 'devops',
    tagline: 'Vendor-neutral instrumentation (OTel) + time-series metrics (Prometheus) & dashboards.',
    tier: 'Core Essential',
    officialUrl: 'https://opentelemetry.io/docs/',
    tags: ['observability', 'metrics', 'tracing', 'logs', 'prometheus', 'grafana'],
    mentalModel:
      'OpenTelemetry provides unified SDKs/collectors for the three telemetry pillars—Traces (distributed request spans), Metrics (counters/histograms), and Logs. Prometheus scrapes `/metrics` endpoints and Grafana visualizes PromQL + traces.',
    architectureSummary: 'App OTel SDK → OTel Collector → Prometheus (metrics) / Tempo (traces) / Loki (logs) → Grafana.',
    scalingModel: 'Tail-based sampling on high-volume traces; Thanos/Mimir for long-term Prometheus storage.',
    whenToUse: [
      'Monitoring Golden Signals (Latency, Traffic, Errors, Saturation) and tracing slow microservice hops.',
    ],
    gotchas: [
      'Never put unbounded high-cardinality values (like `user_id` or `request_id`) in Prometheus metric labels—it explodes time-series memory (use Traces/Logs for IDs!).',
      'Track percentiles (P95/P99) with Histograms (`histogram_quantile`), never averages—averages hide tail latency.',
    ],
    keyPrimitives: ['Traces / Spans / Context Propagation', 'Counters & Histograms', 'PromQL', 'Label Cardinality', 'Golden Signals'],
    cheatSheetTitle: 'PromQL P95 Latency Query',
    cheatSheetLang: 'promql',
    cheatSheet: `# 95th percentile HTTP latency over 5m window
histogram_quantile(
  0.95,
  sum by (le, route) (
    rate(http_request_duration_seconds_bucket[5m])
  )
)`,
    alternatives: [
      { idOrName: 'sentry', contrast: 'Focused on developer-friendly exception stack traces, session replay, and release regressions.' },
    ],
    flashcards: [
      {
        question: 'Why will adding `user_id` as a label on a Prometheus HTTP request counter crash Prometheus?',
        answer: 'Prometheus creates a distinct time series for every unique label combination. Millions of `user_id` values cause a cardinality explosion that exhausts RAM. Put `user_id` in structured logs or trace attributes instead.',
        hint: 'Time-series cardinality explosion.',
      },
    ],
    quiz: {
      scenario: 'Your API’s *average* latency is 45ms, yet 5% of checkout users experience 8-second freezes. Which Prometheus metric type & query reveals this?',
      options: [
        'A Gauge averaged across 24 hours',
        'A Histogram metric queried with `histogram_quantile(0.95, rate(..._bucket[5m]))`',
        'A Counter divided by uptime',
        'High-cardinality `request_id` labels',
      ],
      correctIndex: 1,
      explanation: 'Averages mask tail latency. Histograms bucket request durations so `histogram_quantile` surfaces P95/P99 spikes.',
    },
  },
  {
    id: 'sentry',
    name: 'Sentry',
    category: 'devops',
    tagline: 'Real-time error tracking, source-mapped stack traces, and performance profiling.',
    tier: 'Industry Standard',
    officialUrl: 'https://docs.sentry.io/',
    tags: ['errors', 'monitoring', 'sourcemaps', 'breadcrumbs', 'release'],
    mentalModel:
      'Captures unhandled exceptions and breadcrumbs (recent network/DOM/console events) in browser/server SDKs, de-minifies stack traces using uploaded Source Maps tied to release SHAs, and groups identical issues.',
    architectureSummary: 'Client/Server SDK → Ingestion Relay → Symbolication (Source Maps) → Issue Grouping & Alerts.',
    scalingModel: 'Event sampling (`tracesSampleRate`) + dynamic spike protection.',
    whenToUse: [
      'Catching production frontend JS crashes, backend exceptions, and release regressions immediately.',
    ],
    gotchas: [
      'Upload Source Maps to Sentry privately during CI and delete `.map` files from public CDN output so users can’t read unminified source while Sentry still symbolicates traces.',
      'Scrub PII (passwords, tokens, Authorization headers) via `beforeSend` hooks.',
    ],
    keyPrimitives: ['Source Maps', 'Breadcrumbs', 'Release Tagging', 'Traces Sample Rate', 'PII Scrubbing'],
    cheatSheetTitle: 'Sentry Init with Release & PII Filter',
    cheatSheetLang: 'typescript',
    cheatSheet: `Sentry.init({
  dsn: process.env.SENTRY_DSN,
  release: process.env.GIT_SHA,
  tracesSampleRate: 0.1,
  beforeSend(event) {
    if (event.request?.headers) delete event.request.headers['authorization'];
    return event;
  },
});`,
    alternatives: [
      { idOrName: 'prometheus-grafana-otel', contrast: 'Infrastructure metrics & distributed tracing rather than app crash grouping.' },
    ],
    flashcards: [
      {
        question: 'How do you get readable TypeScript stack traces in Sentry without exposing `.map` source files to the public browser?',
        answer: 'Upload source maps directly to Sentry during the CI build (`sentry-cli` / Vite plugin with `filesToDeleteAfterUpload`) and omit/delete `.map` files from the deployed public `dist/` assets.',
        hint: 'CI upload + strip public maps.',
      },
    ],
    quiz: {
      scenario: 'Production frontend error reports in Sentry only show `at a.b (main.3f9a.js:1:48291)` instead of readable component file/line numbers. What step was skipped?',
      options: [
        'Setting `tracesSampleRate: 1.0`',
        'Uploading matching Source Maps with the matching `release` identifier during the build',
        'Switching from HTTPS to HTTP',
        'Adding Prometheus histograms',
      ],
      correctIndex: 1,
      explanation: 'Minified production bundles require matching Source Maps associated with the build’s `release` tag so Sentry can symbolicate frames.',
    },
  },
  {
    id: 'jwt',
    name: 'JWT (JSON Web Tokens)',
    category: 'security',
    tagline: 'Compact signed (JWS) claims payload used for stateless auth & short-lived access tokens.',
    tier: 'Core Essential',
    officialUrl: 'https://jwt.io/introduction',
    tags: ['auth', 'tokens', 'jws', 'jwks', 'cookies', 'stateless'],
    mentalModel:
      'Three Base64URL-encoded segments (`header.payload.signature`). Anyone can decode the payload—only the cryptographic signature guarantees integrity. Best kept short-lived (5–15 min) paired with revocable refresh tokens.',
    architectureSummary: 'Asymmetric RS256/EdDSA or HMAC HS256 signed token verified statelessly via public JWKS.',
    scalingModel: 'Zero DB lookup per API request to verify signature; revocation requires short TTL or Redis blocklist.',
    whenToUse: [
      'Short-lived API access tokens, service-to-service auth, and federated OIDC ID tokens.',
    ],
    gotchas: [
      'JWT payloads are Base64URL-encoded, NOT encrypted (anyone can read them)—never put secrets or sensitive PII inside.',
      'You cannot immediately revoke a stateless JWT on logout unless TTL is tiny or you check a denylist.',
      'Always validate `alg` (reject `alg: none`), `iss`, `aud`, and `exp`—and prefer `HttpOnly; Secure; SameSite=Lax` cookies over `localStorage` in browsers to mitigate XSS token theft.',
    ],
    keyPrimitives: ['Header.Payload.Signature', 'Base64URL (Not Encrypted!)', 'JWKS Public Key Rotation', 'Short Access + Refresh Token', 'HttpOnly Cookie'],
    cheatSheetTitle: 'Verify Asymmetric JWT via JWKS (jose)',
    cheatSheetLang: 'typescript',
    cheatSheet: `import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));
const { payload } = await jwtVerify(token, JWKS, {
  issuer: 'https://auth.example.com',
  audience: 'api://billing',
});`,
    alternatives: [
      { idOrName: 'redis', contrast: 'Opaque session ID cookie backed by Redis gives instant server-side revocation & smaller headers.' },
      { idOrName: 'oauth-oidc', contrast: 'Full authorization/authentication protocol that often *issues* JWTs.' },
    ],
    flashcards: [
      {
        question: 'Why should browser apps avoid storing long-lived JWTs in `localStorage`?',
        answer: 'Any XSS vulnerability (or compromised third-party script) can read `localStorage` and exfiltrate the token. Storing tokens in `HttpOnly; Secure; SameSite=Lax` cookies blocks JS access.',
        hint: 'XSS read access vs HttpOnly cookie.',
      },
    ],
    quiz: {
      scenario: 'An admin revokes a compromised user’s access in Postgres, yet the user’s 7-day stateless JWT continues working on every microservice for days. Why?',
      options: [
        'Base64URL prevents expiration checks',
        'Stateless JWT verification only checks the cryptographic signature and `exp` locally without consulting a central session store',
        'HTTPS caches Authorization headers for 7 days',
        'RS256 disables token expiry',
      ],
      correctIndex: 1,
      explanation: 'Stateless JWTs stay valid until `exp`. Use short-lived access tokens (5–15 min) + revocable refresh tokens (or opaque Redis sessions).',
    },
  },
  {
    id: 'oauth-oidc',
    name: 'OAuth 2.0 & OpenID Connect (OIDC)',
    category: 'security',
    tagline: 'Standardized delegated authorization (OAuth 2.0) and identity layer (OIDC) with PKCE.',
    tier: 'Core Essential',
    officialUrl: 'https://oauth.net/2/',
    tags: ['oauth2', 'oidc', 'pkce', 'sso', 'auth', 'authorization-code'],
    mentalModel:
      'OAuth 2.0 grants *delegated authorization* (Access Tokens with scopes, e.g., "read calendar"); OIDC adds an *authentication* identity layer on top via an ID Token + `/userinfo`. Modern apps always use Authorization Code Flow + PKCE.',
    architectureSummary: 'Browser → Auth Server (`/authorize` + PKCE challenge) → Code → Backchannel `/token` exchange.',
    scalingModel: 'Stateless OIDC discovery (`/.well-known/openid-configuration`) + JWKS caching.',
    whenToUse: [
      'Social login ("Sign in with Google/GitHub"), enterprise SSO, and third-party API permissions.',
    ],
    gotchas: [
      'Implicit Flow (`response_type=token` in URL fragment) is deprecated—always use Authorization Code + PKCE even for SPAs.',
      'Always verify a random `state` parameter on callback to block Login CSRF attacks, and `nonce` in OIDC ID tokens.',
      'Never use an OAuth Access Token from Google as proof of identity to your own backend without verifying the OIDC ID Token or calling Google’s tokeninfo/userinfo.',
    ],
    keyPrimitives: ['Authorization Code + PKCE', 'Access Token vs ID Token', 'Refresh Token Rotation', 'state (CSRF) & nonce', 'Scopes'],
    cheatSheetTitle: 'PKCE Challenge Generation',
    cheatSheetLang: 'typescript',
    cheatSheet: `// 1. Generate high-entropy code_verifier & SHA-256 code_challenge
const verifier = crypto.randomUUID() + crypto.randomUUID();
const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
const challenge = btoa(String.fromCharCode(...new Uint8Array(hash)))
  .replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
// 2. Send code_challenge + code_challenge_method=S256 to /authorize
// 3. Exchange authorization code + raw code_verifier at /token`,
    alternatives: [
      { idOrName: 'auth0-clerk', contrast: 'Managed identity platforms implementing OAuth 2.0/OIDC/Passkeys out of the box.' },
    ],
    flashcards: [
      {
        question: 'What problem does PKCE (`code_challenge` / `code_verifier`) solve in OAuth 2.0?',
        answer: 'It prevents authorization code interception attacks (e.g., malicious mobile apps or browser extensions intercepting the redirect URI) because only the client holding the secret `code_verifier` can exchange the code for tokens.',
        hint: 'Authorization code interception.',
      },
    ],
    quiz: {
      scenario: 'During an OAuth 2.0 login callback `/auth/callback?code=xyz`, an attacker tricks a victim’s browser into visiting the attacker’s callback URL so the victim logs into the attacker’s account. Which missing check prevents this Login CSRF?',
      options: [
        'Base64-encoding the client_id',
        'Validating an unpredictable per-session `state` parameter bound to the user’s browser session',
        'Using HTTP instead of HTTPS',
        'Omitting `scope=openid`',
      ],
      correctIndex: 1,
      explanation: 'A cryptographically random `state` stored in an HttpOnly session cookie ensures the OAuth callback belongs to the browser that started the login flow.',
    },
  },
  {
    id: 'auth0-clerk',
    name: 'Auth0, Clerk & Firebase Auth',
    category: 'security',
    tagline: 'Managed authentication providers for MFA, Passkeys, SSO, and RBAC organizations.',
    tier: 'Industry Standard',
    officialUrl: 'https://clerk.com/docs',
    tags: ['auth', 'passkeys', 'mfa', 'saml', 'sso', 'rbac'],
    mentalModel:
      'Offloads password hashing, brute-force protection, email/OTP verification, Passkeys (WebAuthn), and Enterprise SAML/OIDC SSO to specialized identity providers that issue signed session JWTs for your backend.',
    architectureSummary: 'Hosted/embedded Auth UI → Identity Provider → Short-lived JWT/Session Cookie → Your Backend.',
    scalingModel: 'Scales authentication independently; keep app-specific user profile/billing rows synced in your DB.',
    whenToUse: [
      'SaaS apps needing MFA, Passkeys, magic links, or B2B Enterprise SAML SSO without writing security plumbing.',
    ],
    gotchas: [
      'Sync `user.id` (sub claim) into your own database via webhooks or just-in-time provisioning—don’t query the Auth provider API on every page load.',
      'Enforce authorization (RBAC/tenant ownership) on your own server routes; authentication (“who are you”) is not authorization (“what can you access”).',
    ],
    keyPrimitives: ['Passkeys / WebAuthn', 'B2B Organizations / RBAC', 'SAML 2.0 / OIDC SSO', 'Session Sync Webhooks'],
    cheatSheetTitle: 'Verify Clerk/Auth Provider Middleware Pattern',
    cheatSheetLang: 'typescript',
    cheatSheet: `// Always derive userId from verified token, never from req.body.userId!
const { userId, orgRole } = await verifySessionToken(req);
if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
if (orgRole !== 'org:admin') return Response.json({ error: 'Forbidden' }, { status: 403 });`,
    alternatives: [
      { idOrName: 'oauth-oidc', contrast: 'Underlying open protocol if self-hosting with Keycloak, Better Auth, or Lucia patterns.' },
    ],
    flashcards: [
      {
        question: 'What is the difference between Authentication (401) and Authorization (403)?',
        answer: 'Authentication verifies *who* the caller is (missing/invalid credentials → 401 Unauthorized). Authorization checks *what* that authenticated caller is allowed to do (insufficient role/ownership → 403 Forbidden).',
        hint: 'Identity vs permissions.',
      },
    ],
    quiz: {
      scenario: 'User A is logged in with a valid JWT, edits `/api/invoices/999` (belonging to User B), and succeeds because the backend only checked `if (!req.user) return 401`. What vulnerability is this?',
      options: [
        'Missing TLS certificate',
        'Broken Object Level Authorization (BOLA / IDOR)—authenticated identity wasn’t checked for resource ownership',
        'XSS via CSS grid',
        'SQLite WAL lock contention',
      ],
      correctIndex: 1,
      explanation: 'BOLA/IDOR (OWASP API #1) occurs when endpoints authenticate the caller but forget to verify ownership (`WHERE id = $1 AND owner_id = $2`).',
    },
  },
  {
    id: 'tls-cors-csp',
    name: 'TLS, CORS & CSP (Web Security)',
    category: 'security',
    tagline: 'Transport encryption (TLS 1.3), cross-origin browser policy (CORS), and XSS defense (CSP).',
    tier: 'Core Essential',
    officialUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS',
    tags: ['security', 'https', 'cors', 'csp', 'xss', 'headers'],
    mentalModel:
      'TLS encrypts traffic in transit (Let’s Encrypt ACME). CORS is a *browser-enforced* Same-Origin relaxation telling browsers which foreign origins may read responses. CSP tells browsers which script/style sources are trusted to execute.',
    architectureSummary: 'TLS 1.3 handshake + HTTP Response Security Headers (`Access-Control-*`, `Content-Security-Policy`, `HSTS`).',
    scalingModel: 'Enforced at CDN/reverse-proxy/edge layer with near-zero overhead.',
    whenToUse: [
      'Every production web app and public API.',
    ],
    gotchas: [
      'CORS does NOT protect your API from `curl`, bots, or attackers—it only controls browser cross-origin reads.',
      'Never combine `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true` (browsers reject it; never blindly reflect `Origin`!).',
      'Always escape/sanitize untrusted HTML AND pair with a nonce/strict CSP to block XSS.',
    ],
    keyPrimitives: ['CORS Preflight (OPTIONS)', 'Access-Control-Allow-Origin', 'Content-Security-Policy (Nonce)', 'HSTS', 'ACME / Let’s Encrypt'],
    cheatSheetTitle: 'Strict Security Headers & CORS Allowlist',
    cheatSheetLang: 'http',
    cheatSheet: `Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-{RANDOM}'; object-src 'none'
Access-Control-Allow-Origin: https://app.example.com
Vary: Origin`,
    alternatives: [
      { idOrName: 'nginx-caddy', contrast: 'Usually configured at your reverse proxy or Cloudflare edge.' },
    ],
    flashcards: [
      {
        question: 'If you allow specific dynamic origins in `Access-Control-Allow-Origin`, why MUST you also send `Vary: Origin`?',
        answer: 'Otherwise CDNs or browser caches could cache a response with `Allow-Origin: https://a.com` and serve it to `https://b.com`, breaking CORS.',
        hint: 'CDN cache key.',
      },
    ],
    quiz: {
      scenario: 'A junior engineer says "Our admin `/api/delete-all` endpoint has no auth token, but it’s safe because we set strict CORS to only allow `https://admin.example.com`." Why is this dangerously wrong?',
      options: [
        'CORS only applies on port 80',
        'CORS is enforced only by browsers; `curl`, scripts, and attackers bypass CORS completely',
        'OPTIONS requests delete databases',
        'CSP disables HTTPS',
      ],
      correctIndex: 1,
      explanation: 'CORS is a browser Same-Origin Policy relaxation, NOT an authentication or server access-control boundary.',
    },
  },
  {
    id: 'vault-secrets',
    name: 'Secrets Management (Vault / Cloud KMS)',
    category: 'security',
    tagline: 'Centralized encrypted secret storage, dynamic DB leases, and key rotation.',
    tier: 'Industry Standard',
    officialUrl: 'https://developer.hashicorp.com/vault/docs',
    tags: ['secrets', 'vault', 'kms', 'rotation', 'env'],
    mentalModel:
      'Replaces static `.env` files with audited, encrypted secret stores (HashiCorp Vault, AWS Secrets Manager, Doppler/Infisical) capable of issuing short-lived dynamic database credentials and rotating keys automatically.',
    architectureSummary: 'Encrypted Seal/KMS backend + AppRole/OIDC identity auth + dynamic leased secrets.',
    scalingModel: 'Sidecar injectors / CSI drivers / runtime SDK fetch with TTL renewal.',
    whenToUse: [
      'Managing API keys, DB credentials, signing certificates, and encryption keys across dev/staging/prod.',
    ],
    gotchas: [
      'Never commit `.env` files to Git—use `.env.example` with dummy placeholders + pre-commit secret scanning (`gitleaks`).',
      'Client-side `VITE_*` / `NEXT_PUBLIC_*` env vars are bundled visibly into browser JS—never put private keys there.',
    ],
    keyPrimitives: ['Dynamic Leases', 'Envelope Encryption (KMS)', 'OIDC Auth', 'Audit Logs', 'Secret Scanning'],
    cheatSheetTitle: 'Pre-Commit Secret Hygiene',
    cheatSheetLang: 'bash',
    cheatSheet: `# Scan entire git history for leaked credentials
gitleaks detect --source . --verbose

# Rule of thumb: VITE_ / NEXT_PUBLIC_ = public browser bundle!`,
    alternatives: [
      { idOrName: 'github-actions', contrast: 'Use GitHub Environments + OIDC to avoid static cloud keys altogether.' },
    ],
    flashcards: [
      {
        question: 'Why are `VITE_STRIPE_SECRET` or `NEXT_PUBLIC_API_SECRET` dangerous in frontend frameworks?',
        answer: 'Any env var prefixed with `VITE_` or `NEXT_PUBLIC_` is statically inlined into the JavaScript bundle shipped to every user’s browser.',
        hint: 'Static client bundle inlining.',
      },
    ],
    quiz: {
      scenario: 'How does HashiCorp Vault’s Dynamic Secrets engine limit the blast radius if an app container is compromised?',
      options: [
        'It encrypts CSS stylesheets',
        'It generates unique short-lived DB credentials per app instance with a short TTL that auto-expire and can be revoked per lease',
        'It stores passwords in localStorage',
        'It disables TLS certificates',
      ],
      correctIndex: 1,
      explanation: 'Dynamic leased credentials avoid shared static root passwords and automatically expire or revoke cleanly.',
    },
  },
  {
    id: 'kafka',
    name: 'Apache Kafka',
    category: 'messaging',
    tagline: 'Distributed, durable, replayable append-only event log for high-throughput streaming.',
    tier: 'Core Essential',
    officialUrl: 'https://kafka.apache.org/documentation/',
    tags: ['streaming', 'events', 'partitions', 'consumer-group', 'cdc'],
    mentalModel:
      'Appends immutable events into partitioned, disk-persisted commit logs retained for days or forever. Consumers pull at their own pace and track numeric offsets—meaning multiple independent consumer groups can replay the same stream.',
    architectureSummary: 'Brokers + Topics split into ordered Partitions + Consumer Groups tracking Offsets (KRaft consensus).',
    scalingModel: 'Partition count = max parallelism per consumer group; partition key preserves per-entity ordering.',
    whenToUse: [
      'High-throughput event pipelines, CDC (Debezium), audit logs, microservice event sourcing, and multi-consumer fan-out.',
    ],
    gotchas: [
      'Ordering is guaranteed *only within a single partition*, never globally across a topic—use `entityId` as the partition key.',
      'Adding more consumers than partitions leaves extra consumers completely idle.',
      'Heavy overkill for simple background email/PDF jobs—use SQS or BullMQ instead.',
    ],
    keyPrimitives: ['Topic & Partition', 'Partition Key (Ordering)', 'Consumer Group', 'Offset Commit', 'Retention & Compaction'],
    cheatSheetTitle: 'Partition Key & Consumer Group Mental Model',
    cheatSheetLang: 'text',
    cheatSheet: `Topic: "orders" (4 partitions)
Key: "user_42"  --> hash("user_42") % 4 --> always Partition 2 (ordered!)

Consumer Group A ("billing"):   reads P0..P3 independently at its own offset
Consumer Group B ("analytics"): reads P0..P3 independently + can replay from offset 0`,
    alternatives: [
      { idOrName: 'rabbitmq', contrast: 'Smart broker routing/per-message ack & deletion; no built-in historical replay.' },
      { idOrName: 'sqs-bullmq', contrast: 'Simpler managed/Redis work queues without managing Kafka brokers/partitions.' },
    ],
    flashcards: [
      {
        question: 'If a Kafka topic has 4 partitions and a Consumer Group runs 6 consumer instances, how many consumers actively receive messages?',
        answer: 'Only 4 consumers receive messages (one or more partitions each). The 2 extra consumers sit idle as standbys because a partition is consumed by at most one consumer per group.',
        hint: 'Max parallelism = partition count.',
      },
    ],
    quiz: {
      scenario: 'Your `order-events` Kafka topic processes `OrderCreated` before `OrderCancelled` sometimes out of order across 8 partitions. How do you guarantee events for the *same order* process strictly in order?',
      options: [
        'Disable consumer groups',
        'Set `orderId` as the Kafka message partition key so all events for that order land in the same partition',
        'Switch Kafka retention to 1 second',
        'Run 16 consumers in the group',
      ],
      correctIndex: 1,
      explanation: 'Kafka guarantees strict FIFO ordering within each partition. Hashing by `orderId` keeps all events for an order on one partition.',
    },
  },
  {
    id: 'rabbitmq',
    name: 'RabbitMQ',
    category: 'messaging',
    tagline: 'AMQP message broker with rich Exchange routing, per-message acks, and dead-letter queues.',
    tier: 'Industry Standard',
    officialUrl: 'https://www.rabbitmq.com/docs',
    tags: ['amqp', 'broker', 'queues', 'dlq', 'routing'],
    mentalModel:
      'Producers publish to *Exchanges* (Direct, Topic, Fanout) which route messages via bindings into *Queues*. Once a consumer ACKs a message, the broker removes it—classic "smart broker, dumb consumer".',
    architectureSummary: 'Producers → Exchanges (Bindings) → Quorum/Classic Queues → Consumers (ACK/NACK → DLQ).',
    scalingModel: 'Competing consumers on a queue; Quorum Queues (Raft) for HA.',
    whenToUse: [
      'Complex routing rules (topic wildcards `orders.*.eu`), task queues with priority/TTL, and per-message ACK/DLQ workflows.',
    ],
    gotchas: [
      'Messages are deleted once acknowledged—unlike Kafka, you cannot replay last week’s events.',
      'Set `prefetch` (QoS) carefully: unlimited prefetch floods one slow worker’s memory while others sit idle.',
      'Unbounded queues cause high RAM/disk paging; attach Dead-Letter Exchanges (DLX) and TTLs.',
    ],
    keyPrimitives: ['Exchange (Direct/Topic/Fanout)', 'Bindings', 'ACK / NACK', 'Prefetch (QoS)', 'Dead-Letter Exchange (DLX)'],
    cheatSheetTitle: 'Safe Worker Prefetch & DLX Topology',
    cheatSheetLang: 'text',
    cheatSheet: `Producer -> Topic Exchange ("events")
  -- binding: "email.#" --> Queue ("email_jobs", x-dead-letter-exchange: "dlx")
Consumer sets channel.prefetch(10) and basicAck(msg) ONLY after DB/API succeeds.`,
    alternatives: [
      { idOrName: 'kafka', contrast: 'High-throughput replayable log rather than transient routed task queues.' },
      { idOrName: 'sqs-bullmq', contrast: 'Serverless AWS SQS or Redis-backed BullMQ require less broker ops.' },
    ],
    flashcards: [
      {
        question: 'What happens in RabbitMQ if a worker omits `prefetch` (QoS) and 10,000 heavy PDF jobs sit in the queue?',
        answer: 'RabbitMQ pushes all 10,000 unacked messages immediately to the first connected worker, risking OOM crash and starving new workers that spin up.',
        hint: 'Push-based delivery without QoS cap.',
      },
    ],
    quiz: {
      scenario: 'A malformed message keeps crashing your RabbitMQ worker every time it’s redelivered (`nack(requeue=true)`), creating an infinite poison-pill loop. How do you stop it?',
      options: [
        'Increase prefetch to 5000',
        'Configure a Dead-Letter Exchange (DLX) + Quorum Queue `delivery-limit` (or `nack(requeue=false)`) to shunt poison messages after N failures',
        'Switch the exchange to Fanout',
        'Disable ACKs completely',
      ],
      correctIndex: 1,
      explanation: 'Routing failed messages after N attempts to a Dead-Letter Queue (DLQ) isolates poison pills so healthy jobs keep moving.',
    },
  },
  {
    id: 'sqs-bullmq',
    name: 'Amazon SQS & BullMQ (Background Jobs)',
    category: 'messaging',
    tagline: 'Managed cloud queues (SQS) and Redis-backed Node job queues (BullMQ) for async work.',
    tier: 'Core Essential',
    officialUrl: 'https://docs.bullmq.io/',
    tags: ['queues', 'jobs', 'sqs', 'bullmq', 'retries', 'dlq'],
    mentalModel:
      'Decouples slow/flaky tasks (emails, video transcoding, AI batching) from HTTP requests. SQS offers zero-ops AWS cloud queues with Visibility Timeouts; BullMQ adds rich retries, backoff, delays, and cron jobs on Redis.',
    architectureSummary: 'Producer enqueue → Queue (Visibility Timeout / Redis Sorted Sets) → Worker pool → DLQ.',
    scalingModel: 'Scale worker replicas on queue depth (`ApproximateNumberOfMessages`).',
    whenToUse: [
      'Moving slow work out of HTTP request paths, rate-limited third-party API calls, and scheduled retries.',
    ],
    gotchas: [
      'SQS Standard delivers *at-least-once* and best-effort order—workers must be idempotent! (Use SQS FIFO only when strict order/dedup is required).',
      'If an SQS job takes 45s but `VisibilityTimeout` is 30s, another worker picks up the same job at 31s—set VisibilityTimeout > max job duration or extend heartbeat.',
      'BullMQ relies on Redis `noeviction` memory policy so queued jobs are never evicted.',
    ],
    keyPrimitives: ['Visibility Timeout', 'Exponential Backoff', 'Dead-Letter Queue (DLQ)', 'Idempotent Workers', 'SQS Standard vs FIFO'],
    cheatSheetTitle: 'BullMQ Job with Exponential Retry',
    cheatSheetLang: 'typescript',
    cheatSheet: `await emailQueue.add('send-receipt', { orderId }, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: 1000,
  removeOnFail: 5000,
});`,
    alternatives: [
      { idOrName: 'kafka', contrast: 'Use Kafka for multi-consumer event streaming & replay, not simple job queues.' },
      { idOrName: 'redis', contrast: 'BullMQ runs directly on Redis Sorted Sets & Lua scripts.' },
    ],
    flashcards: [
      {
        question: 'What is SQS `VisibilityTimeout` and what bug occurs if it is shorter than your worker’s processing time?',
        answer: 'VisibilityTimeout hides a received message from other workers while it’s processed. If processing takes longer than the timeout, SQS makes the message visible again and a second worker processes it concurrently.',
        hint: 'Duplicate concurrent processing.',
      },
    ],
    quiz: {
      scenario: 'Your SQS worker takes 2 minutes to transcode a video, while the queue’s `VisibilityTimeout` is 30 seconds. Every video gets transcoded 4 times simultaneously. Fix?',
      options: [
        'Switch to SQS FIFO with the same 30s timeout',
        'Increase `VisibilityTimeout` above max job duration (or call `ChangeMessageVisibility` heartbeats while working)',
        'Delete the message *before* downloading the video',
        'Set `WaitTimeSeconds` to 0',
      ],
      correctIndex: 1,
      explanation: 'Extending or raising `VisibilityTimeout` prevents SQS from re-exposing an in-flight message to other workers prematurely.',
    },
  },
];
