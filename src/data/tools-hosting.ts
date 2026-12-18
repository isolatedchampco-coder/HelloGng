import type { ToolEntry } from '../types';

export const HOSTING_TOOLS: ToolEntry[] = [
  {
    id: 'aws',
    name: 'AWS Core (EC2, S3, Lambda, RDS)',
    category: 'hosting',
    tagline: 'Industry-standard cloud building blocks from object storage to serverless & VPCs.',
    tier: 'Core Essential',
    officialUrl: 'https://docs.aws.amazon.com/',
    tags: ['cloud', 's3', 'lambda', 'ec2', 'rds', 'iam', 'vpc'],
    mentalModel:
      'Provides granular infrastructure primitives inside isolated Regions and Availability Zones (AZs). IAM controls least-privilege permissions, VPCs isolate private subnets, S3 stores durable objects, and Lambda/EC2/ECS run compute.',
    architectureSummary: 'Region → Multi-AZ VPC (Public/Private Subnets) + IAM Roles + Managed Services (S3/RDS/Lambda).',
    scalingModel: 'Auto Scaling Groups, serverless concurrency (Lambda), multi-AZ RDS, CloudFront CDN.',
    whenToUse: [
      'Production systems needing deep compliance, VPC isolation, S3 object pipelines, or full architectural control.',
    ],
    gotchas: [
      'NAT Gateway data processing + cross-AZ traffic + CloudFront egress costs can surprise teams if unmonitored.',
      'Never commit static IAM access keys—use short-lived IAM Roles (IRSA / OIDC for GitHub Actions).',
      'Putting Lambda inside a VPC requires VPC Endpoints or a NAT Gateway to reach external internet APIs.',
    ],
    keyPrimitives: ['IAM Least Privilege', 'VPC Public/Private Subnets', 'S3 Presigned URLs', 'Lambda Cold Starts', 'Multi-AZ RDS'],
    cheatSheetTitle: 'S3 Presigned Upload URL (Zero Server Proxy)',
    cheatSheetLang: 'typescript',
    cheatSheet: `import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const url = await getSignedUrl(
  new S3Client({ region: 'us-east-1' }),
  new PutObjectCommand({ Bucket: 'app-uploads', Key: \`avatars/\${userId}.webp\`, ContentType: 'image/webp' }),
  { expiresIn: 120 }
);`,
    alternatives: [
      { idOrName: 'gcp', contrast: 'Cleaner global VPC model, Cloud Run DX, and BigQuery analytics.' },
      { idOrName: 'vercel', contrast: 'Managed frontend/edge DX built on top of AWS primitives without manual VPC/IAM setup.' },
    ],
    flashcards: [
      {
        question: 'Why should browser file uploads use an S3 Presigned URL instead of uploading through your API server?',
        answer: 'Uploading directly from browser → S3 avoids saturating your API server’s RAM, bandwidth, and serverless payload limits (e.g. 4.5-6 MB), while keeping the bucket private.',
        hint: 'Direct client-to-object-store offload.',
      },
    ],
    quiz: {
      scenario: 'Your AWS Lambda function is placed inside a private VPC subnet to talk to RDS, and suddenly all outbound calls to the Stripe API time out. Why?',
      options: [
        'Lambda functions cannot make HTTPS requests',
        'Private subnets have no direct internet route; outbound traffic needs a NAT Gateway (in a public subnet) or VPC Endpoints',
        'S3 blocks outbound DNS resolution',
        'IAM roles expire inside VPCs',
      ],
      correctIndex: 1,
      explanation: 'Lambdas inside a VPC do not get public IPs. Outbound internet calls require routing through a NAT Gateway in a public subnet (or PrivateLink/VPC Endpoints for AWS services).',
    },
  },
  {
    id: 'gcp',
    name: 'Google Cloud (Cloud Run, GKE, BigQuery)',
    category: 'hosting',
    tagline: 'Container-native serverless (Cloud Run), Kubernetes (GKE), and petabyte analytics.',
    tier: 'Industry Standard',
    officialUrl: 'https://cloud.google.com/docs',
    tags: ['gcp', 'cloud-run', 'bigquery', 'gke', 'iam'],
    mentalModel:
      'Centers around global VPC networking, project-level resource hierarchies, Cloud Run (stateless request-driven containers scaling to zero), and BigQuery (serverless columnar warehouse).',
    architectureSummary: 'Organization → Projects → Global VPC + Cloud Run / GKE + Cloud SQL + BigQuery.',
    scalingModel: 'Cloud Run scales container instances per concurrent requests (0 → N in seconds).',
    whenToUse: [
      'Running arbitrary Docker containers serverlessly on Cloud Run without managing Kubernetes clusters.',
      'Large-scale data warehousing (BigQuery) or Google Workspace/Gemini AI integrations.',
    ],
    gotchas: [
      'Cloud Run CPU is throttled outside active requests unless "CPU always allocated" is enabled—don’t run background threads after returning a response.',
      'BigQuery scans can get pricey fast; always partition/cluster tables and avoid `SELECT *`.',
    ],
    keyPrimitives: ['Cloud Run Concurrency', 'Artifact Registry', 'Workload Identity', 'BigQuery Partitioning', 'Cloud Armor'],
    cheatSheetTitle: 'Deploy Container to Cloud Run',
    cheatSheetLang: 'bash',
    cheatSheet: `gcloud run deploy api-service \\
  --source . \\
  --region us-central1 \\
  --concurrency 80 \\
  --min-instances 1 \\
  --allow-unauthenticated`,
    alternatives: [
      { idOrName: 'aws', contrast: 'Broader service catalog and enterprise market share; steeper IAM/VPC boilerplate.' },
      { idOrName: 'flyio', contrast: 'Multi-region stateful microVMs with simpler developer ergonomics for small teams.' },
    ],
    flashcards: [
      {
        question: 'How does Cloud Run differ from AWS Lambda in handling concurrent requests?',
        answer: 'Each Cloud Run container instance handles up to N concurrent requests (default 80) in one process, cutting cold starts and memory waste compared to Lambda’s 1-request-per-execution-environment model.',
        hint: 'Multi-request concurrency per container.',
      },
    ],
    quiz: {
      scenario: 'A Node.js API on Cloud Run returns `202 Accepted` immediately and spawns an unawaited `setTimeout`/Promise to send a report email. Half the emails never send. Why?',
      options: [
        'Node.js drops unresolved promises on HTTP 202',
        'Cloud Run throttles CPU to near-zero as soon as no active HTTP request is open',
        'Cloud Run only supports Python',
        'BigQuery intercepts SMTP traffic',
      ],
      correctIndex: 1,
      explanation: 'In request-based billing, Cloud Run freezes/throttles container CPU once the HTTP response finishes. Use Cloud Tasks or Pub/Sub for async background work.',
    },
  },
  {
    id: 'azure',
    name: 'Microsoft Azure',
    category: 'hosting',
    tagline: 'Enterprise cloud platform integrating Entra ID, Container Apps, AKS, and .NET/AI ecosystems.',
    tier: 'Industry Standard',
    officialUrl: 'https://learn.microsoft.com/azure/',
    tags: ['cloud', 'enterprise', 'entra-id', 'aks', 'container-apps'],
    mentalModel:
      'Organizes resources under Management Groups → Subscriptions → Resource Groups, backed by Microsoft Entra ID (RBAC) and first-class enterprise networking, Azure Container Apps (KEDA serverless containers), and Azure OpenAI.',
    architectureSummary: 'Subscriptions → Resource Groups + Entra ID Managed Identities + VNet + PaaS/AKS.',
    scalingModel: 'Azure Container Apps KEDA event autoscaling, App Service slots, Cosmos DB multi-region.',
    whenToUse: [
      'Enterprise organizations standardized on Microsoft 365 / Entra ID SSO, hybrid AD, or Azure OpenAI.',
    ],
    gotchas: [
      'Resource Group deletion deletes everything inside it—lock production groups.',
      'Managed Identities eliminate connection-string secrets; avoid storing SAS tokens in app settings.',
    ],
    keyPrimitives: ['Resource Groups', 'Entra ID & Managed Identity', 'Azure Container Apps', 'Deployment Slots', 'Key Vault'],
    cheatSheetTitle: 'Deploy with Azure CLI',
    cheatSheetLang: 'bash',
    cheatSheet: `az group create --name rg-prod --location eastus
az containerapp up \\
  --name web-api \\
  --resource-group rg-prod \\
  --source . \\
  --ingress external --target-port 8080`,
    alternatives: [
      { idOrName: 'aws', contrast: 'Larger startup/cloud-native ecosystem.' },
      { idOrName: 'gcp', contrast: 'Stronger data analytics (BigQuery) and Kubernetes origin.' },
    ],
    flashcards: [
      {
        question: 'What is the purpose of Azure App Service Deployment Slots?',
        answer: 'Staging slots run a separate warm instance of your app; swapping staging → production performs a zero-downtime VIP swap with instant rollback capability.',
        hint: 'Zero-downtime blue/green swap.',
      },
    ],
    quiz: {
      scenario: 'Your team wants zero-downtime releases and instant 5-second rollbacks on Azure App Service without changing DNS records. Which feature provides this?',
      options: [
        'Azure Blob Lifecycle rules',
        'Deployment Slots (staging-to-production VIP swap)',
        'Entra ID Conditional Access',
        'Azure Resource Locks',
      ],
      correctIndex: 1,
      explanation: 'Deployment Slots warm up the new version on a staging slot and swap virtual IPs atomically with production.',
    },
  },
  {
    id: 'vercel',
    name: 'Vercel',
    category: 'hosting',
    tagline: 'Frontend Cloud with instant Git preview deployments, Edge Network, and Fluid Compute.',
    tier: 'Core Essential',
    officialUrl: 'https://vercel.com/docs',
    tags: ['nextjs', 'frontend', 'serverless', 'edge', 'preview-deployments'],
    mentalModel:
      'Turns every Git push into an immutable, globally cached deployment with automatic PR preview URLs, routing static assets to Edge CDN and dynamic routes to serverless/edge functions.',
    architectureSummary: 'Git-driven CI/CD + Edge CDN + Serverless/Fluid Compute Functions + ISR Cache.',
    scalingModel: 'Automatic per-request function scaling + global Edge Network caching.',
    whenToUse: [
      'Next.js, React, SvelteKit, and Vite apps prioritizing developer velocity and per-PR previews.',
    ],
    gotchas: [
      'Serverless functions are stateless and time-bounded—no long-lived WebSocket servers or local SQLite files.',
      'Unoptimized images, high bandwidth egress, or chatty SSR can trigger surprise overage bills if caching headers aren’t tuned.',
      'Environment variable updates only take effect on the *next* deployment.',
    ],
    keyPrimitives: ['Preview Deployments', 'ISR (Incremental Static Regeneration)', 'Edge Middleware', 'Fluid Compute', 'Skew Protection'],
    cheatSheetTitle: 'vercel.json Headers & Cron Config',
    cheatSheetLang: 'json',
    cheatSheet: `{
  "crons": [{ "path": "/api/cleanup", "schedule": "0 3 * * *" }],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    }
  ]
}`,
    alternatives: [
      { idOrName: 'cloudflare', contrast: 'Often far cheaper egress/compute at scale using Workers & Pages.' },
      { idOrName: 'netlify', contrast: 'Very similar Git-preview Jamstack workflow with Netlify Blobs & Forms.' },
    ],
    flashcards: [
      {
        question: 'Why does changing an Environment Variable in Vercel Dashboard not immediately affect your live site?',
        answer: 'Environment variables are injected at build/deployment time (and bundled into serverless snapshots). You must trigger a redeploy for changes to take effect.',
        hint: 'Build/deploy snapshot immutability.',
      },
    ],
    quiz: {
      scenario: 'Your Next.js app hosted on Vercel tries to open a persistent Socket.IO server inside `/api/socket` to track live cursors, and connections drop after seconds. Why?',
      options: [
        'Vercel blocks HTTPS traffic on port 443',
        'Vercel serverless functions are ephemeral request/response invocations, not persistent Socket processes',
        'Next.js does not support JSON over TCP',
        'Preview Deployments disable JavaScript',
      ],
      correctIndex: 1,
      explanation: 'Serverless platforms terminate functions shortly after responses complete. Host WebSockets on Fly.io/Railway or use managed Pub/Sub (Ably/Pusher/PartyKit).',
    },
  },
  {
    id: 'netlify',
    name: 'Netlify',
    category: 'hosting',
    tagline: 'Composable web platform for static sites, edge functions, forms, and deploy previews.',
    tier: 'Industry Standard',
    officialUrl: 'https://docs.netlify.com/',
    tags: ['jamstack', 'cdn', 'edge-functions', 'forms', 'previews'],
    mentalModel:
      'Builds static/SSR bundles from Git onto a global atomic CDN—each deploy is an immutable snapshot with instant atomic rollbacks, Deno-based Edge Functions, and built-in form/identity hooks.',
    architectureSummary: 'Atomic Edge CDN deploys + AWS Lambda Functions + Deno Edge Functions.',
    scalingModel: 'CDN-first static distribution with auto-scaling serverless/edge handlers.',
    whenToUse: [
      'Marketing sites, docs, Astro/Eleventy/Vite SPAs, and Jamstack apps needing atomic rollbacks and built-in form handling.',
    ],
    gotchas: [
      'Standard Netlify Functions have a 10s default synchronous timeout (use Background Functions for up to 15 min).',
      'SPA client-side routes 404 on hard refresh unless you add a `/* /index.html 200` rewrite in `_redirects` or `netlify.toml`.',
    ],
    keyPrimitives: ['Atomic Deploys', '_redirects / netlify.toml', 'Edge Functions (Deno)', 'Background Functions', 'Deploy Previews'],
    cheatSheetTitle: 'netlify.toml SPA Rewrite & Headers',
    cheatSheetLang: 'toml',
    cheatSheet: `[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/api/*"
  to = "https://api.example.com/:splat"
  status = 200

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200`,
    alternatives: [
      { idOrName: 'vercel', contrast: 'Deeper first-party Next.js integration.' },
      { idOrName: 'cloudflare', contrast: 'Zero-egress-fee R2 storage and Workers isolates.' },
    ],
    flashcards: [
      {
        question: 'Why do Single-Page Apps (SPAs) return 404 when refreshing `/dashboard/settings` on static hosts like Netlify until configured?',
        answer: 'The CDN looks for a literal `/dashboard/settings.html` file. Adding a catch-all rewrite (`/* -> /index.html` with status 200) lets the client router handle the URL.',
        hint: 'Server path lookup vs client-side routing.',
      },
    ],
    quiz: {
      scenario: 'Users visiting `/tools/postgres` directly on your Vite React SPA deployed to Netlify see a 404 page, even though navigating from `/` works. What fixes it?',
      options: [
        'Enable CORS on the browser',
        'Add a `/* -> /index.html` status 200 rewrite rule in `netlify.toml` or `_redirects`',
        'Move `index.html` into `src/`',
        'Convert the app to WebSockets',
      ],
      correctIndex: 1,
      explanation: 'A status-200 rewrite serves `index.html` for all non-file paths so the SPA router renders the route without a 301 redirect.',
    },
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare (Workers, Pages, R2, D1)',
    category: 'hosting',
    tagline: 'Global anycast edge platform with V8 isolate compute and zero-egress R2 storage.',
    tier: 'Core Essential',
    officialUrl: 'https://developers.cloudflare.com/',
    tags: ['edge', 'workers', 'r2', 'cdn', 'd1', 'durable-objects', 'waf'],
    mentalModel:
      'Runs JavaScript/Wasm inside lightweight V8 Isolates across 300+ edge cities instead of heavy containers—yielding ~0ms cold starts. Durable Objects provide single-threaded strongly consistent edge state & WebSockets.',
    architectureSummary: 'Anycast Edge Network (DNS/WAF/CDN) + V8 Isolates + R2 (S3-compatible) + D1 (SQLite) + Durable Objects.',
    scalingModel: 'Globally distributed automatically across every PoP; Durable Objects scale horizontally per object ID.',
    whenToUse: [
      'Ultra-low-latency API gateways, auth/AB-testing middleware, global SaaS, and media storage without S3 egress bills (R2).',
      'Stateful WebSocket rooms or rate limiters via Durable Objects.',
    ],
    gotchas: [
      'Workers are NOT full Node.js—some native C++ npm packages won’t run even with `nodejs_compat`.',
      'Workers enforce strict CPU-time limits (not wall-clock I/O wait), so heavy synchronous loops hit CPU ceilings.',
      'Proxied orange-cloud DNS records mask your origin IP and enforce a 100s request timeout unless using Workers/Streams.',
    ],
    keyPrimitives: ['V8 Isolates', 'Wrangler CLI', 'R2 (Zero Egress)', 'Durable Objects', 'KV vs D1', 'WAF & Rate Limiting'],
    cheatSheetTitle: 'Cloudflare Worker + R2 Bucket Handler',
    cheatSheetLang: 'typescript',
    cheatSheet: `export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const key = new URL(request.url).pathname.slice(1);
    const object = await env.MY_BUCKET.get(key);
    if (!object) return new Response('Not found', { status: 404 });
    return new Response(object.body, {
      headers: { 'etag': object.httpEtag, 'cache-control': 'public, max-age=3600' },
    });
  },
};`,
    alternatives: [
      { idOrName: 'aws', contrast: 'Full Linux/Node runtime compatibility, but higher egress fees and slower cold starts.' },
      { idOrName: 'flyio', contrast: 'Runs full Docker Linux microVMs globally when you need arbitrary binaries or Python/Go servers.' },
    ],
    flashcards: [
      {
        question: 'Why do Cloudflare Workers start in <5ms compared to 200-800ms container/Lambda cold starts?',
        answer: 'Workers spin up lightweight V8 Isolates inside an already-running multi-tenant V8 process rather than booting a separate Linux container or microVM per function.',
        hint: 'V8 Isolate vs Linux VM/container.',
      },
    ],
    quiz: {
      scenario: 'Your team hosts 40 TB of user videos and gets hit with massive AWS S3 data-transfer-out bills. Migrating object storage to Cloudflare R2 solves this because:',
      options: [
        'R2 compresses all MP4s automatically by 90%',
        'R2 provides an S3-compatible API with zero egress (bandwidth-out) fees',
        'R2 stores files inside browser IndexedDB',
        'R2 disables HTTP caching',
      ],
      correctIndex: 1,
      explanation: 'Cloudflare R2 charges for storage and class A/B operations but has $0 egress fees, dramatically lowering media-heavy bills.',
    },
  },
  {
    id: 'flyio',
    name: 'Fly.io',
    category: 'hosting',
    tagline: 'Run full Docker containers as Firecracker microVMs close to users worldwide.',
    tier: 'Industry Standard',
    officialUrl: 'https://fly.io/docs/',
    tags: ['containers', 'microvm', 'firecracker', 'websockets', 'multi-region'],
    mentalModel:
      'Converts any Dockerfile into lightweight Firecracker microVMs deployed across global regions behind an Anycast proxy (`fly-proxy`) that can wake stopped machines on incoming requests and route by region.',
    architectureSummary: 'Anycast Fly Proxy → WireGuard private mesh (`6PN`) → Firecracker microVMs + NVMe volumes.',
    scalingModel: 'Scale Machine count across regions; `fly-replay` header routes writes to the primary region.',
    whenToUse: [
      'Stateful WebSocket servers, Python/Go/Rust APIs, background workers, or multi-region LiteFS SQLite apps.',
    ],
    gotchas: [
      'Volumes are pinned to a single physical NVMe host—always run ≥2 machines or automated backups for HA.',
      'Auto-stop/start saves money, but stateful apps must handle graceful SIGTERM draining.',
    ],
    keyPrimitives: ['Firecracker microVMs', 'fly.toml', 'fly-replay Header', '6PN Private Mesh', 'Volumes'],
    cheatSheetTitle: 'fly.toml Multi-Machine Service',
    cheatSheetLang: 'toml',
    cheatSheet: `app = "realtime-api"
primary_region = "iad"

[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = "stop"
  auto_start_machines = true
  min_machines_running = 1`,
    alternatives: [
      { idOrName: 'cloudflare', contrast: 'V8 isolates only (no arbitrary Docker binaries), zero-config global scale.' },
      { idOrName: 'railway-render', contrast: 'Simpler single-region PaaS with managed databases built in.' },
    ],
    flashcards: [
      {
        question: 'How does the `fly-replay` HTTP response header enable multi-region read replicas with single-primary writes?',
        answer: 'A read replica in Tokyo handles GETs locally; when it receives a POST/write, it returns `fly-replay: region=iad` so Fly’s edge proxy transparently replays the request to the primary region.',
        hint: 'Proxy-level request rerouting.',
      },
    ],
    quiz: {
      scenario: 'You have a Python FastAPI service using C-extension ML libraries AND persistent WebSockets, and want simple multi-region Docker hosting without managing Kubernetes. Which platform fits best?',
      options: [
        'Netlify static hosting',
        'Fly.io running Firecracker microVMs from your Dockerfile',
        'Cloudflare Pages static assets',
        'Firebase Hosting alone',
      ],
      correctIndex: 1,
      explanation: 'Fly.io runs standard Docker images in fast-booting Firecracker microVMs with persistent TCP/WebSockets and global Anycast routing.',
    },
  },
  {
    id: 'railway-render',
    name: 'Railway & Render',
    category: 'hosting',
    tagline: 'Modern developer PaaS platforms for services, cron jobs, workers, and managed DBs.',
    tier: 'Industry Standard',
    officialUrl: 'https://docs.railway.com/',
    tags: ['paas', 'heroku-alternative', 'containers', 'postgres', 'cron'],
    mentalModel:
      'Gives you a Heroku-like experience for Dockerfiles, background workers, Redis, and Postgres on a single project canvas—abstracting VPCs, TLS certs, and load balancers.',
    architectureSummary: 'Git/Docker builds + Private internal networking + Managed Postgres/Redis + Cron/Workers.',
    scalingModel: 'Vertical RAM/CPU sliders + horizontal replicas + internal private DNS.',
    whenToUse: [
      'Startups and full-stack teams wanting API + Worker + Postgres + Redis in 5 minutes without AWS boilerplate.',
    ],
    gotchas: [
      'Ephemeral container filesystems reset on every redeploy—store uploads in S3/R2, not local disk.',
      'Use internal private networking URLs (`*.railway.internal`) between API and DB to avoid public egress charges.',
    ],
    keyPrimitives: ['Private Internal Networking', 'Background Workers', 'Render Blueprints (render.yaml)', 'Healthchecks'],
    cheatSheetTitle: 'render.yaml Infrastructure Blueprint',
    cheatSheetLang: 'yaml',
    cheatSheet: `services:
  - type: web
    name: api
    runtime: node
    buildCommand: npm ci && npm run build
    startCommand: npm start
    healthCheckPath: /healthz
  - type: worker
    name: queue-worker
    runtime: node
    startCommand: npm run worker`,
    alternatives: [
      { idOrName: 'aws', contrast: 'Cheaper at massive scale and deeper compliance, at the cost of high DevOps overhead.' },
      { idOrName: 'vercel', contrast: 'Better for frontend/Next.js edge caching; weaker for always-on workers and stateful queues.' },
    ],
    flashcards: [
      {
        question: 'Why should your backend on Railway/Render connect to Redis or Postgres via private internal DNS instead of the public proxy URL?',
        answer: 'Private internal hostnames stay inside the platform’s private network, lowering latency, avoiding public internet exposure, and eliminating public egress bandwidth fees.',
        hint: 'Security, latency, and egress fees.',
      },
    ],
    quiz: {
      scenario: 'Your Express API deployed on Render saves user profile photos to `./uploads/` on disk. After pushing a small CSS fix and redeploying, all uploaded photos disappear. Why?',
      options: [
        'Render deletes `.webp` files automatically',
        'Container filesystems on PaaS platforms are ephemeral across deploys; persistent files require object storage (S3/R2) or an attached Disk',
        'Git overwrote the server RAM',
        'HTTPS certificates reset local folders',
      ],
      correctIndex: 1,
      explanation: 'Containers are rebuilt fresh on every deploy. Always persist user uploads in object storage like S3 or Cloudflare R2.',
    },
  },
  {
    id: 'firebase-hosting',
    name: 'Firebase Hosting & App Hosting',
    category: 'hosting',
    tagline: 'Google CDN static hosting and Git-connected SSR hosting (Next.js/Angular) with Cloud Run.',
    tier: 'Industry Standard',
    officialUrl: 'https://firebase.google.com/docs/hosting',
    tags: ['firebase', 'cdn', 'ssr', 'apphosting', 'google-cloud'],
    mentalModel:
      'Classic Firebase Hosting pushes static SPAs & rewrites to a global CDN in one CLI deploy. Firebase App Hosting connects to GitHub and orchestrates Cloud Build, Cloud Run SSR, and Cloud CDN via `apphosting.yaml`.',
    architectureSummary: 'Static CDN (`firebase.json`) or Git-triggered SSR (`apphosting.yaml` → Cloud Build + Cloud Run).',
    scalingModel: 'Global CDN edge caching + Cloud Run SSR autoscaling.',
    whenToUse: [
      'Apps already using Firebase Auth/Firestore wanting tight same-project hosting and preview channels.',
    ],
    gotchas: [
      'Classic Hosting (`firebase deploy`) serves static files + Cloud Functions rewrites; full Next.js/Angular SSR belongs on Firebase App Hosting.',
      'Requires Blaze (pay-as-you-go) plan for Cloud Functions / App Hosting SSR backends.',
    ],
    keyPrimitives: ['firebase.json Rewrites', 'Preview Channels', 'apphosting.yaml', 'Cloud Secret Manager'],
    cheatSheetTitle: 'firebase.json SPA Hosting Config',
    cheatSheetLang: 'json',
    cheatSheet: `{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  }
}`,
    alternatives: [
      { idOrName: 'vercel', contrast: 'Richer Next.js ecosystem features if you are not tied to Firebase/GCP.' },
      { idOrName: 'cloudflare', contrast: 'Lower bandwidth costs and Workers edge logic.' },
    ],
    flashcards: [
      {
        question: 'When should you choose Firebase App Hosting over classic Firebase Hosting?',
        answer: 'Use classic Firebase Hosting for static sites/SPAs (Vite/React) and API rewrites. Use Firebase App Hosting for full-stack SSR frameworks (Next.js, Angular SSR) with GitHub CI/CD.',
        hint: 'Static SPA vs SSR framework.',
      },
    ],
    quiz: {
      scenario: 'You want to deploy a static React Vite SPA to Firebase Hosting and preview a PR before merging to main without overwriting production. What built-in feature helps?',
      options: [
        'Firebase Crashlytics',
        'Firebase Hosting Preview Channels (`firebase hosting:channel:deploy`)',
        'Firestore Composite Indexes',
        'Cloud SQL Proxy',
      ],
      correctIndex: 1,
      explanation: 'Preview channels spin up temporary HTTPS URLs for a build so teams can verify changes before deploying to the live channel.',
    },
  },
];
