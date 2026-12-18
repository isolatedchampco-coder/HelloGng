import type { ToolEntry } from '../types';

export const INFRA_TOOLS: ToolEntry[] = [
  {
    id: 'docker',
    name: 'Docker & Containers',
    category: 'containers',
    tagline: 'OCI container packaging isolating app binaries, dependencies, and runtime layers.',
    tier: 'Core Essential',
    officialUrl: 'https://docs.docker.com/',
    tags: ['containers', 'dockerfile', 'oci', 'multi-stage', 'buildkit'],
    mentalModel:
      'Uses Linux kernel namespaces (process/network/filesystem isolation) and cgroups (CPU/RAM limits) on a shared host kernel. Images are immutable union-filesystem layers cached from top to bottom.',
    architectureSummary: 'Immutable layered OCI image → ephemeral writable container layer via namespaces & cgroups.',
    scalingModel: 'Replicate stateless containers across orchestrators (Compose, ECS, Cloud Run, Kubernetes).',
    whenToUse: [
      'Consistent dev-to-prod packaging for any language runtime, sidecars, and CI build environments.',
    ],
    gotchas: [
      'Put `COPY package*.json` + `RUN npm ci` BEFORE `COPY . .` so source code edits don’t bust dependency layer cache.',
      'Use multi-stage builds (`FROM node:22-alpine AS builder` → minimal runtime/distroless) to slash image size and CVEs.',
      'Don’t run containers as `root` in production (`USER node` / non-root UID) and never bake `.env` secrets into image layers.',
    ],
    keyPrimitives: ['Layer Caching', 'Multi-Stage Build', '.dockerignore', 'Namespaces & cgroups', 'Non-Root USER'],
    cheatSheetTitle: 'Production Multi-Stage Dockerfile',
    cheatSheetLang: 'dockerfile',
    cheatSheet: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
USER node
COPY --from=build /app/dist ./dist
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev
CMD ["node", "dist/server.js"]`,
    alternatives: [
      { idOrName: 'kubernetes', contrast: 'Docker builds/runs containers on a host; Kubernetes schedules them across a cluster.' },
    ],
    flashcards: [
      {
        question: 'Why does copying `package.json` and running `npm ci` before `COPY . .` speed up Docker builds?',
        answer: 'Docker caches each layer sequentially. When `package-lock.json` hasn’t changed, `npm ci` reuses the cached dependency layer even when application source files change.',
        hint: 'Instruction-order layer invalidation.',
      },
    ],
    quiz: {
      scenario: 'You accidentally `COPY .env.prod /app/.env` in layer 3 of a Dockerfile and then add `RUN rm /app/.env` in layer 4. Are your secrets safe in the pushed image?',
      options: [
        'Yes, `rm` erases all prior layer bytes',
        'No! Layer 3 still contains `.env.prod` permanently in the image history/tarball',
        'Only if you use Alpine Linux',
        'Yes, if `CMD` runs as non-root',
      ],
      correctIndex: 1,
      explanation: 'OCI image layers are additive and immutable. Deleting a file in a later RUN only adds a whiteout marker; the secret remains inspectable in the earlier layer.',
    },
  },
  {
    id: 'docker-compose',
    name: 'Docker Compose',
    category: 'containers',
    tagline: 'Declarative multi-container local dev and single-host deployment orchestration.',
    tier: 'Core Essential',
    officialUrl: 'https://docs.docker.com/compose/',
    tags: ['compose', 'local-dev', 'containers', 'volumes', 'networking'],
    mentalModel:
      'Defines services, shared bridge networks (DNS by service name), named volumes, and healthcheck-gated startup dependencies in a single `compose.yaml` file.',
    architectureSummary: 'Single-host multi-container stack with automatic internal DNS per service.',
    scalingModel: 'Single host (great for local dev, CI integration tests, or small VPS prod stacks).',
    whenToUse: [
      'Spinning up App + Postgres + Redis + Mailpit locally with one `docker compose up` command.',
    ],
    gotchas: [
      '`depends_on: [db]` alone only waits for container start, NOT Postgres readiness—use `condition: service_healthy` with `healthcheck`.',
      'Inside Compose, services reach Postgres at host `db:5432`, NOT `localhost:5432`.',
    ],
    keyPrimitives: ['compose.yaml', 'Service DNS', 'healthcheck + service_healthy', 'Named Volumes', 'Bind Mounts'],
    cheatSheetTitle: 'Healthcheck-Gated Compose Stack',
    cheatSheetLang: 'yaml',
    cheatSheet: `services:
  db:
    image: postgres:17-alpine
    environment: { POSTGRES_PASSWORD: dev }
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 5
  api:
    build: .
    depends_on:
      db: { condition: service_healthy }
    ports: ["8080:8080"]`,
    alternatives: [
      { idOrName: 'kubernetes', contrast: 'Use Compose for single-host/dev; Kubernetes for multi-node HA clusters.' },
    ],
    flashcards: [
      {
        question: 'Why does `api` fail with ECONNREFUSED on startup in Docker Compose even when `depends_on: [db]` is set?',
        answer: 'Plain `depends_on` only waits for the container process to launch, not for Postgres to finish initializing. Add a `healthcheck` on `db` and `condition: service_healthy`.',
        hint: 'Container started vs port ready.',
      },
    ],
    quiz: {
      scenario: 'Your API container in `compose.yaml` tries to connect to `postgres://postgres:dev@localhost:5432/app` and gets ECONNREFUSED. Why?',
      options: [
        'Postgres only accepts IPv6 inside Docker',
        '`localhost` inside the API container refers to the API container itself, not the `db` service—use the Compose service name `db:5432`',
        'Docker Compose disables TCP port 5432',
        'Named volumes block localhost',
      ],
      correctIndex: 1,
      explanation: 'Each container has its own network namespace (`localhost`). Compose creates an internal DNS entry matching each service name (e.g., `db`).',
    },
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes (K8s)',
    category: 'containers',
    tagline: 'Declarative container orchestrator managing scheduling, self-healing, and autoscaling.',
    tier: 'Core Essential',
    officialUrl: 'https://kubernetes.io/docs/home/',
    tags: ['k8s', 'pods', 'deployments', 'ingress', 'helm', 'hpa'],
    mentalModel:
      'Runs continuous reconciliation control loops comparing desired state (YAML specs in etcd) against actual cluster node state. Pods wrap containers; Deployments manage ReplicaSets; Services provide stable cluster DNS/load balancing.',
    architectureSummary: 'Control Plane (API Server, etcd, Scheduler, Controller Manager) + Worker Nodes (kubelet, kube-proxy).',
    scalingModel: 'Horizontal Pod Autoscaler (HPA) + Cluster Autoscaler / Karpenter.',
    whenToUse: [
      'Multi-service platforms needing vendor-neutral orchestration, fine-grained bin packing, service meshes, or custom operators.',
    ],
    gotchas: [
      'Readiness vs Liveness probes: failing a *Readiness* probe removes the Pod from Service endpoints cleanly; failing *Liveness* kills & restarts the container.',
      'Always set CPU/Memory `requests` (for scheduling) and Memory `limits` (avoiding noisy-neighbor OOMKills).',
      'Don’t jump to Kubernetes for a 2-person CRUD app—Cloud Run, Fly.io, or ECS Fargate saves months of ops tax.',
    ],
    keyPrimitives: ['Pod & Deployment', 'Service & Ingress', 'ConfigMap & Secret', 'Readiness vs Liveness Probe', 'HPA', 'Helm'],
    cheatSheetTitle: 'Production Deployment + Probes',
    cheatSheetLang: 'yaml',
    cheatSheet: `apiVersion: apps/v1
kind: Deployment
metadata: { name: api }
spec:
  replicas: 3
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      containers:
        - name: api
          image: ghcr.io/org/api:1.4.2
          resources:
            requests: { cpu: "250m", memory: "256Mi" }
            limits: { memory: "512Mi" }
          readinessProbe:
            httpGet: { path: /readyz, port: 8080 }`,
    alternatives: [
      { idOrName: 'gcp', contrast: 'Cloud Run gives container autoscaling without managing K8s nodes/control planes.' },
      { idOrName: 'docker-compose', contrast: 'Simple single-host alternative for small deployments and local dev.' },
    ],
    flashcards: [
      {
        question: 'What is the operational difference between a Kubernetes `readinessProbe` and `livenessProbe`?',
        answer: 'A failing `readinessProbe` stops sending Service traffic to the Pod (ideal during startup or DB dependency hiccups). A failing `livenessProbe` kills and restarts the container (ideal for deadlocks).',
        hint: 'Traffic routing vs container restart.',
      },
    ],
    quiz: {
      scenario: 'Your Kubernetes Pod temporarily loses connection to an external payment gateway, causing its `/health` livenessProbe to fail—which triggers a CrashLoopBackOff storm across all pods. What probe should external dependency checks use?',
      options: [
        'startupProbe only',
        'readinessProbe (so traffic pauses without killing healthy processes)',
        'etcd snapshot probe',
        'DaemonSet affinity',
      ],
      correctIndex: 1,
      explanation: 'Liveness probes should only check internal process health (deadlock). Dependency readiness belongs in `readinessProbe` so pods aren’t restarted needlessly.',
    },
  },
  {
    id: 'terraform',
    name: 'Terraform / OpenTofu',
    category: 'containers',
    tagline: 'Declarative Infrastructure-as-Code (IaC) provisioning cloud resources via state.',
    tier: 'Core Essential',
    officialUrl: 'https://developer.hashicorp.com/terraform/docs',
    tags: ['iac', 'hcl', 'cloud', 'state', 'plan-apply', 'opentofu'],
    mentalModel:
      'Compares your desired HCL configuration files against a recorded `terraform.tfstate` snapshot and live cloud APIs to compute a deterministic DAG execution plan (`plan` → `apply`).',
    architectureSummary: 'HCL Modules + Providers (AWS/GCP/Cloudflare) + Remote Locked State (S3/GCS/TFC).',
    scalingModel: 'Modular workspaces / Terragrunt / CI PR-plan workflows.',
    whenToUse: [
      'Version-controlled, peer-reviewed provisioning of VPCs, IAM, DNS, RDS, Kubernetes clusters, and SaaS configs.',
    ],
    gotchas: [
      'Never store `terraform.tfstate` on a laptop or commit it to Git (it holds plaintext secrets!)—use encrypted remote state with state locking.',
      'Manual console edits ("ClickOps") cause state drift—detect with scheduled `terraform plan`.',
      'Renaming a resource block without a `moved {}` block destroys and recreates it!',
    ],
    keyPrimitives: ['init / plan / apply', 'Remote State & Locking', 'Providers & Modules', 'moved {} Block', 'Drift Detection'],
    cheatSheetTitle: 'Remote State & Safe Refactoring Block',
    cheatSheetLang: 'hcl',
    cheatSheet: `terraform {
  backend "s3" {
    bucket       = "org-tf-state"
    key          = "prod/network.tfstate"
    region       = "us-east-1"
    use_lockfile = true
  }
}

moved {
  from = aws_s3_bucket.uploads
  to   = module.storage.aws_s3_bucket.uploads
}`,
    alternatives: [
      { idOrName: 'ansible', contrast: 'Procedural/imperative OS & software configuration inside existing servers.' },
    ],
    flashcards: [
      {
        question: 'Why must Terraform state files live in a remote backend with locking (and never in Git)?',
        answer: 'State files often store plaintext secrets (DB passwords, keys), and concurrent `apply` runs without locking corrupt state or create duplicate cloud resources.',
        hint: 'Secrets + concurrent apply races.',
      },
    ],
    quiz: {
      scenario: 'You refactor a Terraform resource `aws_db_instance.main` into `module.db.aws_db_instance.main` and `terraform plan` threatens to DESTROY and recreate your production database. How do you fix the plan safely?',
      options: [
        'Run `terraform apply -auto-approve` twice',
        'Add a `moved { from = ... to = ... }` block (or `terraform state mv`) so Terraform rebinds state without destroying',
        'Delete `.terraform.lock.hcl`',
        'Switch to Ansible playbooks',
      ],
      correctIndex: 1,
      explanation: 'A `moved` block tells Terraform the resource was refactored in state rather than deleted and recreated.',
    },
  },
  {
    id: 'ansible',
    name: 'Ansible',
    category: 'containers',
    tagline: 'Agentless SSH-based configuration management and automation playbooks.',
    tier: 'Industry Standard',
    officialUrl: 'https://docs.ansible.com/',
    tags: ['automation', 'ssh', 'yaml', 'playbooks', 'configuration-management'],
    mentalModel:
      'Connects over SSH (or WinRM) with zero target daemon required, executing idempotent YAML tasks/roles across server inventories.',
    architectureSummary: 'Control node → SSH → Python modules on managed inventory hosts.',
    scalingModel: 'Dynamic cloud inventories + Ansible Pull / AWX for large fleets.',
    whenToUse: [
      'Configuring bare-metal VMs, hardening OS packages, managing firewalls, or orchestrating rolling server patches.',
    ],
    gotchas: [
      'Make custom `shell`/`command` tasks idempotent using `creates:` or `changed_when:`—otherwise every run mutates the host.',
      'For immutable container fleets or cloud infra, prefer Docker + Terraform over configuring mutable VMs.',
    ],
    keyPrimitives: ['Inventory', 'Playbooks & Roles', 'Idempotent Modules', 'Handlers (notify)', 'Ansible Vault'],
    cheatSheetTitle: 'Idempotent Nginx Setup Playbook',
    cheatSheetLang: 'yaml',
    cheatSheet: `- hosts: webservers
  become: true
  tasks:
    - name: Ensure nginx is installed
      ansible.builtin.apt: { name: nginx, state: present, update_cache: true }
    - name: Deploy site config
      ansible.builtin.template:
        src: site.conf.j2
        dest: /etc/nginx/sites-enabled/app.conf
      notify: Reload nginx
  handlers:
    - name: Reload nginx
      ansible.builtin.service: { name: nginx, state: reloaded }`,
    alternatives: [
      { idOrName: 'terraform', contrast: 'Provisions cloud infrastructure primitives; Ansible configures OS/software inside hosts.' },
    ],
    flashcards: [
      {
        question: 'What is the purpose of `handlers` and `notify` in an Ansible playbook?',
        answer: 'Handlers only run once at the end of a play if at least one notifying task actually reported a change—avoiding unnecessary service restarts on no-op runs.',
        hint: 'Conditional post-change execution.',
      },
    ],
    quiz: {
      scenario: 'Which statement cleanly separates Terraform from Ansible in modern infrastructure?',
      options: [
        'Terraform runs only on Windows; Ansible runs only on AWS',
        'Terraform provisions cloud infrastructure (VPCs, VMs, DBs) via state; Ansible configures software and OS state inside machines over SSH',
        'Ansible replaces Docker images',
        'Terraform cannot manage DNS records',
      ],
      correctIndex: 1,
      explanation: 'Terraform excels at lifecycle-tracked cloud provisioning; Ansible excels at agentless OS/package configuration.',
    },
  },
  {
    id: 'nginx-caddy',
    name: 'Nginx & Caddy (Reverse Proxies)',
    category: 'containers',
    tagline: 'High-performance reverse proxies for TLS termination, routing, compression, and rate limits.',
    tier: 'Core Essential',
    officialUrl: 'https://caddyserver.com/docs/',
    tags: ['proxy', 'tls', 'http2', 'load-balancer', 'ssl', 'gzip'],
    mentalModel:
      'Sits at the edge of your server/VPS accepting public HTTPS traffic, terminating TLS (Caddy automates Let’s Encrypt natively!), compressing responses, enforcing rate limits, and proxying cleanly to local app ports.',
    architectureSummary: 'Event-driven reverse proxy terminating TLS → upstream app pool (`proxy_pass` / `reverse_proxy`).',
    scalingModel: 'Handles tens of thousands of concurrent connections per core.',
    whenToUse: [
      'Exposing Node/Python/Go apps on a VPS, routing multiple domains, serving static assets, or terminating HTTPS.',
    ],
    gotchas: [
      'Always forward `X-Forwarded-For`, `X-Forwarded-Proto`, and `Host` headers (Caddy does this automatically; Nginx requires explicit `proxy_set_header`).',
      'Enable `Upgrade` / `Connection` headers in Nginx if proxying WebSockets, or connections drop at 60s.',
    ],
    keyPrimitives: ['TLS Termination', 'Upstream Load Balancing', 'X-Forwarded-* Headers', 'WebSocket Upgrade', 'Automatic HTTPS (Caddy)'],
    cheatSheetTitle: 'Caddyfile vs Nginx Proxy',
    cheatSheetLang: 'caddyfile',
    cheatSheet: `# Caddyfile: Automatic HTTPS + HTTP/3 + WebSocket + X-Forwarded-* built-in!
api.example.com {
  encode zstd gzip
  reverse_proxy localhost:8080
}`,
    alternatives: [
      { idOrName: 'cloudflare', contrast: 'Global edge proxy/WAF in front of your origin proxy.' },
    ],
    flashcards: [
      {
        question: 'Why does Express/Fastify sometimes think requests are `http://` and share one IP when running behind Nginx?',
        answer: 'Nginx terminates TLS and opens a local HTTP connection to the app. You must forward `X-Forwarded-Proto` / `X-Forwarded-For` and configure `trust proxy` in the app framework.',
        hint: 'Proxy header forwarding + trust proxy.',
      },
    ],
    quiz: {
      scenario: 'Your WebSocket connections through Nginx disconnect cleanly every 60 seconds unless a message was sent, and initial upgrades fail with 400. What Nginx directives are missing?',
      options: [
        'gzip off;',
        '`proxy_http_version 1.1;`, `Upgrade` / `Connection` headers, and a longer `proxy_read_timeout`',
        'A larger MySQL buffer pool',
        'Disabling HTTP/2 on the browser',
      ],
      correctIndex: 1,
      explanation: 'Nginx defaults to HTTP/1.0 upstream (stripping hop-by-hop `Upgrade` headers) and a 60s `proxy_read_timeout`.',
    },
  },
];
