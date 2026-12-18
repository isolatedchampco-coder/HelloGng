import type { CategoryMeta, ComparisonPreset } from '../types';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'databases',
    label: 'Databases & Data Stores',
    shortLabel: 'Databases',
    description: 'Relational, document, key-value, analytical, search, and vector stores.',
    iconName: 'database',
  },
  {
    id: 'apis',
    label: 'API Integrations & Protocols',
    shortLabel: 'APIs',
    description: 'Transport protocols, schemas, real-time streams, auth flows, and third-party SaaS APIs.',
    iconName: 'plug',
  },
  {
    id: 'hosting',
    label: 'Hosting, Cloud & Edge',
    shortLabel: 'Hosting',
    description: 'Hyperscalers, serverless platforms, edge compute, CDNs, and PaaS.',
    iconName: 'cloud',
  },
  {
    id: 'containers',
    label: 'Containers, IaC & Proxies',
    shortLabel: 'Infra & IaC',
    description: 'Containerization, orchestration, declarative infrastructure, and reverse proxies.',
    iconName: 'box',
  },
  {
    id: 'devops',
    label: 'CI/CD, Git & Observability',
    shortLabel: 'DevOps',
    description: 'Version control, pipelines, GitOps, metrics, tracing, and error tracking.',
    iconName: 'activity',
  },
  {
    id: 'security',
    label: 'Auth, Security & Secrets',
    shortLabel: 'Security',
    description: 'Identity providers, tokens, TLS, web security headers, and secret vaults.',
    iconName: 'shield',
  },
  {
    id: 'messaging',
    label: 'Messaging, Queues & Caching',
    shortLabel: 'Queues & Cache',
    description: 'Event streaming, message brokers, background job queues, and edge/search caches.',
    iconName: 'layers',
  },
  {
    id: 'runtime',
    label: 'Runtimes, Frameworks & Tooling',
    shortLabel: 'Web & Runtime',
    description: 'JS/TS runtimes, UI frameworks, full-stack meta-frameworks, and bundlers.',
    iconName: 'code',
  },
  {
    id: 'ai',
    label: 'AI & LLM Integrations',
    shortLabel: 'AI & LLMs',
    description: 'Model APIs, orchestration frameworks, local inference, and model hubs.',
    iconName: 'sparkles',
  },
];

export const COMPARISON_PRESETS: ComparisonPreset[] = [
  {
    id: 'pg-vs-mongo',
    title: 'PostgreSQL vs MongoDB',
    subtitle: 'Relational ACID & JSONB vs Document-first horizontal scale',
    toolIds: ['postgresql', 'mongodb'],
  },
  {
    id: 'rest-vs-graphql',
    title: 'REST (OpenAPI) vs GraphQL',
    subtitle: 'Resource endpoints & HTTP caching vs client-driven graph queries',
    toolIds: ['rest-openapi', 'graphql'],
  },
  {
    id: 'grpc-vs-ws',
    title: 'gRPC vs WebSockets',
    subtitle: 'Typed HTTP/2 RPC contracts vs persistent full-duplex browser sockets',
    toolIds: ['grpc', 'websockets'],
  },
  {
    id: 'vercel-vs-aws',
    title: 'Vercel vs AWS Core',
    subtitle: 'Zero-config frontend/serverless DX vs full cloud infrastructure control',
    toolIds: ['vercel', 'aws'],
  },
  {
    id: 'cf-workers-vs-fly',
    title: 'Cloudflare Workers vs Fly.io',
    subtitle: 'V8 isolate edge functions vs microVM containers near users',
    toolIds: ['cloudflare', 'flyio'],
  },
  {
    id: 'docker-vs-k8s',
    title: 'Docker vs Kubernetes',
    subtitle: 'Container packaging & single-host runtime vs cluster orchestration',
    toolIds: ['docker', 'kubernetes'],
  },
  {
    id: 'kafka-vs-rabbitmq',
    title: 'Apache Kafka vs RabbitMQ',
    subtitle: 'Immutable replayable event log vs smart message routing broker',
    toolIds: ['kafka', 'rabbitmq'],
  },
  {
    id: 'redis-vs-sqlite',
    title: 'Redis vs SQLite',
    subtitle: 'In-memory sub-ms data structures vs embedded transactional file SQL',
    toolIds: ['redis', 'sqlite'],
  },
  {
    id: 'terraform-vs-ansible',
    title: 'Terraform vs Ansible',
    subtitle: 'Declarative stateful cloud provisioning vs procedural config management',
    toolIds: ['terraform', 'ansible'],
  },
  {
    id: 'jwt-vs-oauth',
    title: 'JWT vs OAuth 2.0 / OIDC',
    subtitle: 'Self-contained signed token format vs delegated authorization protocol',
    toolIds: ['jwt', 'oauth-oidc'],
  },
];
