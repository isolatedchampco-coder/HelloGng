import type { ToolEntry } from '../types';

export const API_TOOLS: ToolEntry[] = [
  {
    id: 'rest-openapi',
    name: 'REST & OpenAPI',
    category: 'apis',
    tagline: 'Resource-oriented HTTP APIs standardized with machine-readable OpenAPI specs.',
    tier: 'Core Essential',
    officialUrl: 'https://spec.openapis.org/oas/latest.html',
    tags: ['http', 'rest', 'openapi', 'swagger', 'json', 'caching'],
    mentalModel:
      'Models domain nouns as URI resources manipulated via standard HTTP verbs (GET, POST, PUT, PATCH, DELETE) and status codes, leveraging built-in HTTP caching (ETag, Cache-Control) and OpenAPI YAML/JSON contracts.',
    architectureSummary: 'Stateless HTTP request/response over JSON + OpenAPI 3.1 contract for docs & SDK gen.',
    scalingModel: 'Horizontal stateless servers behind CDNs/reverse proxies that natively cache GET responses.',
    whenToUse: [
      'Public developer APIs, CRUD microservices, and integrations requiring broad client compatibility.',
      'Workloads benefiting from CDN/browser HTTP caching.',
    ],
    gotchas: [
      'Make POST payment/mutation endpoints idempotent via an `Idempotency-Key` header so retries never duplicate actions.',
      'Use cursor pagination (`?cursor=abc`) instead of offset pagination (`?page=500`) on growing feeds.',
      'Return structured error objects (RFC 9457 Problem Details) instead of ambiguous 200 OK error payloads.',
    ],
    keyPrimitives: ['HTTP Verbs & Status Codes', 'Idempotency-Key', 'ETag / Cache-Control', 'Cursor Pagination', 'OpenAPI 3.1'],
    cheatSheetTitle: 'Idempotent REST Endpoint Contract',
    cheatSheetLang: 'yaml',
    cheatSheet: `openapi: 3.1.0
paths:
  /v1/charges:
    post:
      parameters:
        - name: Idempotency-Key
          in: header
          required: true
          schema: { type: string, format: uuid }
      responses:
        "201": { description: Charge created }
        "429": { description: Rate limit exceeded (check Retry-After) }`,
    alternatives: [
      { idOrName: 'graphql', contrast: 'Single endpoint solving over/under-fetching for complex UI graphs, but loses simple HTTP GET caching.' },
      { idOrName: 'grpc', contrast: 'Binary HTTP/2 RPC—much faster for internal service-to-service traffic, awkward in browsers.' },
    ],
    flashcards: [
      {
        question: 'What is the difference between PUT and PATCH in REST?',
        answer: 'PUT replaces the entire target resource representation and is idempotent. PATCH applies partial modifications to a resource.',
        hint: 'Full replacement vs partial update.',
      },
    ],
    quiz: {
      scenario: 'Mobile clients on flaky networks retry a `POST /v1/orders` request after a timeout, accidentally creating duplicate orders. What REST pattern fixes this cleanly?',
      options: [
        'Switch the endpoint to HTTP GET',
        'Require a client-generated `Idempotency-Key` header cached server-side to replay the original response on retry',
        'Return HTTP 204 No Content on every request',
        'Disable HTTPS keep-alive',
      ],
      correctIndex: 1,
      explanation: 'An `Idempotency-Key` lets the server recognize retried POST requests and return the saved result instead of executing the mutation twice.',
    },
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    category: 'apis',
    tagline: 'Strongly typed query language letting clients request the exact shape of data they need.',
    tier: 'Core Essential',
    officialUrl: 'https://graphql.org/learn/',
    tags: ['api', 'schema', 'apollo', 'dataloader', 'federation'],
    mentalModel:
      'Exposes a typed graph schema (Types, Queries, Mutations, Subscriptions) at a single endpoint. Clients declare exact fields, eliminating over-fetching across nested relations, while resolvers fulfill fields server-side.',
    architectureSummary: 'Single `/graphql` endpoint with SDL schema, AST parser, and field-level resolvers.',
    scalingModel: 'DataLoader batching per request, persisted queries (APQ) for CDN GET caching, Federation for teams.',
    whenToUse: [
      'Complex client UIs (web + mobile) needing different subsets of deeply nested data from one API.',
      'BFF (Backend-for-Frontend) aggregating multiple downstream microservices.',
    ],
    gotchas: [
      'N+1 Query Problem: nested field resolvers firing one SQL query per list item—always use DataLoader.',
      'Malicious deeply nested queries (`user.friends.friends...`) can DoS your server without query depth/complexity limits.',
      'Standard POST `/graphql` bypasses CDN HTTP caching unless you use Automatic Persisted Queries (APQ) over GET.',
    ],
    keyPrimitives: ['SDL Schema', 'Resolvers', 'DataLoader (Batching)', 'Query Depth Limiting', 'Persisted Queries'],
    cheatSheetTitle: 'GraphQL Schema + DataLoader Pattern',
    cheatSheetLang: 'graphql',
    cheatSheet: `type Order {
  id: ID!
  totalCents: Int!
  customer: User! # Batched via DataLoader to avoid N+1 SQL queries
}

type Query {
  recentOrders(first: Int = 20, after: String): [Order!]!
}`,
    alternatives: [
      { idOrName: 'rest-openapi', contrast: 'Simpler caching, rate limiting, and file uploads without resolver N+1 hazards.' },
      { idOrName: 'trpc', contrast: 'Zero-schema-codegen TypeScript RPC when client & server live in one TS monorepo.' },
    ],
    flashcards: [
      {
        question: 'How does DataLoader solve the GraphQL N+1 problem?',
        answer: 'Created once per request, DataLoader collects all individual `.load(id)` calls during a single event-loop tick and dispatches one batched query (`WHERE id IN (...)`), caching results for that request.',
        hint: 'Per-request batching and caching.',
      },
    ],
    quiz: {
      scenario: 'Fetching 50 blog posts via GraphQL triggers 1 query for posts plus 50 separate `SELECT * FROM users WHERE id = ?` queries for each post’s author. How do you fix it?',
      options: [
        'Disable GraphQL type checking',
        'Use a per-request DataLoader to batch author IDs into a single `WHERE id IN (...)` query',
        'Convert the Query into a Mutation',
        'Add CORS headers',
      ],
      correctIndex: 1,
      explanation: 'DataLoader batches sibling field resolver calls within a single tick into one batched database lookup and caches per request.',
    },
  },
  {
    id: 'grpc',
    name: 'gRPC & Protocol Buffers',
    category: 'apis',
    tagline: 'High-performance binary RPC framework over HTTP/2 with strict Protobuf contracts.',
    tier: 'Industry Standard',
    officialUrl: 'https://grpc.io/docs/',
    tags: ['rpc', 'protobuf', 'http2', 'streaming', 'microservices'],
    mentalModel:
      'Defines services and binary message schemas in `.proto` files, generating strongly typed client/server stubs in Go, Rust, Java, Python, and TS. Streams multiplexed frames over persistent HTTP/2 connections.',
    architectureSummary: 'Protobuf binary serialization + HTTP/2 multiplexed streams (Unary, Server/Client/Bi-di).',
    scalingModel: 'Requires L7 HTTP/2-aware load balancing (Envoy/Linkerd/gRPC-LB), not naive L4 TCP round-robin.',
    whenToUse: [
      'Low-latency internal microservice-to-microservice communication and polyglot backends.',
      'Bidirectional or server-streaming telemetry/AI token pipelines.',
    ],
    gotchas: [
      'Browsers cannot speak raw gRPC directly—use gRPC-Web or ConnectRPC via an Envoy/gateway proxy.',
      'Naive L4 TCP load balancers pin a long-lived HTTP/2 connection to one backend pod; use L7 Envoy balancing.',
      'Never reuse or change Protobuf field tag numbers (`= 1`, `= 2`)—reserve removed tags to keep wire compatibility.',
    ],
    keyPrimitives: ['Protobuf (.proto)', 'Field Tag Numbers', 'HTTP/2 Multiplexing', 'Deadlines/Timeouts', 'gRPC-Web / Connect'],
    cheatSheetTitle: 'Protobuf Service Definition',
    cheatSheetLang: 'protobuf',
    cheatSheet: `syntax = "proto3";
package billing.v1;

service BillingService {
  rpc GetInvoice (GetInvoiceRequest) returns (Invoice);
  rpc StreamUsage (UsageRequest) returns (stream UsageEvent);
}

message GetInvoiceRequest {
  string invoice_id = 1; // Never change tag numbers once shipped!
}`,
    alternatives: [
      { idOrName: 'rest-openapi', contrast: 'Human-readable JSON & native browser/CDN support; larger payloads.' },
      { idOrName: 'websockets', contrast: 'Native browser full-duplex socket without HTTP/2 Protobuf proxy.' },
    ],
    flashcards: [
      {
        question: 'Why does standard L4 TCP load balancing fail to distribute gRPC traffic evenly across pods?',
        answer: 'gRPC multiplexes all RPC calls over a single long-lived HTTP/2 TCP connection. An L4 balancer routes that entire connection to one pod. You need L7 HTTP/2-aware load balancing (e.g., Envoy).',
        hint: 'Long-lived HTTP/2 connection multiplexing.',
      },
    ],
    quiz: {
      scenario: 'You remove an unused `legacy_code = 3;` field from a `.proto` message used by older mobile clients. What must you do to prevent silent data corruption?',
      options: [
        'Reassign tag `3` to the next new field immediately',
        'Mark tag `3` with `reserved 3;` so it is never reused for another field',
        'Switch from proto3 to JSON',
        'Reset all field numbers starting at 1',
      ],
      correctIndex: 1,
      explanation: 'Protobuf encodes fields by numeric tag, not name. Reusing tag `3` causes old clients to misread the new field as `legacy_code`. Always use `reserved`.',
    },
  },
  {
    id: 'websockets',
    name: 'WebSockets',
    category: 'apis',
    tagline: 'Persistent, full-duplex TCP connection upgraded from HTTP for real-time apps.',
    tier: 'Core Essential',
    officialUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API',
    tags: ['realtime', 'duplex', 'socket', 'chat', 'collaboration'],
    mentalModel:
      'Starts as an HTTP/1.1 `Upgrade: websocket` handshake, then stays open as a stateful, bidirectional binary/text frame channel between client and server.',
    architectureSummary: 'Stateful TCP socket with ping/pong heartbeats + Redis/NATS Pub/Sub backplane across instances.',
    scalingModel: 'Horizontal servers require sticky sessions (for handshake) + shared Pub/Sub fan-out (Redis/Kafka).',
    whenToUse: [
      'Multiplayer collaboration, live trading tickers, chat apps, and real-time gaming.',
    ],
    gotchas: [
      'Stateful connections complicate serverless functions (AWS Lambda/Vercel Serverless don’t hold long sockets—use Durable Objects, Ably/Pusher, or stateful containers).',
      'Half-open zombie connections happen on mobile switches; implement application ping/pong heartbeats + exponential backoff reconnect with jitter.',
      'Multiple backend instances cannot message each other’s clients without a Pub/Sub backplane like Redis.',
    ],
    keyPrimitives: ['HTTP Upgrade Handshake', 'wss:// (TLS)', 'Heartbeat Ping/Pong', 'Backplane Pub/Sub', 'Reconnect Jitter'],
    cheatSheetTitle: 'Resilient Client WebSocket Hook',
    cheatSheetLang: 'typescript',
    cheatSheet: `const ws = new WebSocket('wss://api.example.com/ws');
ws.addEventListener('open', () => ws.send(JSON.stringify({ type: 'subscribe', room: 'general' })));
ws.addEventListener('message', (e) => {
  const event = JSON.parse(e.data);
  handleEvent(event);
});
// Always implement reconnect with exponential backoff + jitter on 'close'`,
    alternatives: [
      { idOrName: 'sse', contrast: 'Simpler HTTP-native server-to-client streaming with automatic browser reconnection.' },
      { idOrName: 'grpc', contrast: 'Typed streaming for service-to-service traffic rather than browser sockets.' },
    ],
    flashcards: [
      {
        question: 'When scaling a WebSocket backend to 4 server instances, why do users connected to Server A miss messages sent from Server B?',
        answer: 'Each server only holds TCP sockets in its own process memory. You need a shared Pub/Sub backplane (like Redis Pub/Sub or NATS) so servers broadcast events to all instances.',
        hint: 'In-memory socket maps across processes.',
      },
    ],
    quiz: {
      scenario: 'Your live dashboard only pushes server updates (stock prices, AI tokens) to browsers and never needs high-frequency upstream client messages. Why might SSE beat WebSockets?',
      options: [
        'SSE runs over UDP for lower latency',
        'SSE uses standard HTTP with automatic browser reconnection (`EventSource`), firewall friendliness, and zero upgrade complexity',
        'SSE supports binary multiplayer game state better than WebSockets',
        'WebSockets cannot use TLS encryption',
      ],
      correctIndex: 1,
      explanation: 'For unidirectional server-to-client streams, Server-Sent Events (SSE) ride on standard HTTP/2, auto-reconnect natively via `Last-Event-ID`, and pass corporate proxies easily.',
    },
  },
  {
    id: 'sse',
    name: 'Server-Sent Events (SSE)',
    category: 'apis',
    tagline: 'Lightweight HTTP standard for unidirectional real-time server-to-client streams.',
    tier: 'Industry Standard',
    officialUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events',
    tags: ['streaming', 'ai-tokens', 'http', 'eventsource', 'realtime'],
    mentalModel:
      'Keeps a standard HTTP response open with `Content-Type: text/event-stream`, pushing `data: ...\n\n` frames down to the browser. `EventSource` automatically reconnects and sends `Last-Event-ID` to resume.',
    architectureSummary: 'Standard HTTP/2 chunked stream (`text/event-stream`); no protocol upgrade needed.',
    scalingModel: 'Multiplexes cleanly over HTTP/2 (avoids HTTP/1.1 6-connection-per-origin browser cap).',
    whenToUse: [
      'Streaming LLM token responses, live notifications, build logs, and progress feeds.',
    ],
    gotchas: [
      'Over HTTP/1.1, browsers allow only ~6 concurrent connections per domain—HTTP/2 raises this to 100+.',
      'Reverse proxies (like Nginx) buffer responses by default; disable buffering (`X-Accel-Buffering: no`) or events stall.',
      'Native `EventSource` only supports GET without custom headers; use `fetch()` streaming for POST/Bearer auth.',
    ],
    keyPrimitives: ['text/event-stream', 'EventSource', 'Last-Event-ID', 'X-Accel-Buffering: no', 'HTTP/2 Multiplexing'],
    cheatSheetTitle: 'Node/Web Standard SSE Stream Response',
    cheatSheetLang: 'typescript',
    cheatSheet: `return new Response(stream, {
  headers: {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no', // Disable Nginx proxy buffering!
  },
});
// Frame format: "id: 42\nevent: token\ndata: {\"text\":\"Hello\"}\n\n"`,
    alternatives: [
      { idOrName: 'websockets', contrast: 'Required when clients also stream high-frequency messages upstream.' },
    ],
    flashcards: [
      {
        question: 'Why do SSE events sometimes arrive in big delayed chunks behind Nginx?',
        answer: 'Nginx buffers upstream responses by default. Set `proxy_buffering off;` or return the header `X-Accel-Buffering: no` so events flush immediately.',
        hint: 'Reverse proxy response buffering.',
      },
    ],
    quiz: {
      scenario: 'You need to stream an LLM response after sending a large JSON prompt in a POST body with an `Authorization: Bearer` header. Why can’t you use the browser’s `new EventSource(url)` directly?',
      options: [
        'EventSource does not support UTF-8 text',
        'Browser EventSource only sends GET requests and does not allow custom Authorization headers',
        'EventSource only works over ws:// URLs',
        'SSE cannot stream more than 64 KB',
      ],
      correctIndex: 1,
      explanation: 'Native `EventSource` is restricted to GET without custom headers. Use `fetch()` with `ReadableStream` (`response.body.getReader()`) for POST SSE streams.',
    },
  },
  {
    id: 'webhooks',
    name: 'Webhooks & Event Delivery',
    category: 'apis',
    tagline: 'Event-driven HTTP callbacks pushing async state changes between services.',
    tier: 'Core Essential',
    officialUrl: 'https://standardwebhooks.com/',
    tags: ['events', 'hmac', 'idempotency', 'retries', 'stripe'],
    mentalModel:
      'Instead of polling an API repeatedly, the provider sends an HTTP POST payload signed with an HMAC-SHA256 signature to your endpoint when an event occurs. Receivers verify, enqueue, and return 2xx fast.',
    architectureSummary: 'Signed HTTP POST + timestamped HMAC header + async worker queue + exponential retry.',
    scalingModel: 'Decouple receiver HTTP handler (verify + enqueue) from heavy business logic via a queue.',
    whenToUse: [
      'Payment confirmations (Stripe), Git events (GitHub), CI triggers, and async SaaS workflows.',
    ],
    gotchas: [
      'Always verify the HMAC signature against the **raw** request body bytes (before JSON parsing) and reject stale timestamps (>5 min) to stop replay attacks.',
      'Return 200/202 immediately before slow DB/email work; providers time out (~5-10s) and retry, causing storms.',
      'Providers guarantee at-least-once delivery, not exactly-once—deduplicate by `event.id`.',
    ],
    keyPrimitives: ['HMAC-SHA256 Signature', 'Raw Body Verification', 'Replay Timestamp Window', 'Idempotent Event ID', '2xx Fast Ack'],
    cheatSheetTitle: 'Constant-Time HMAC Signature Check',
    cheatSheetLang: 'typescript',
    cheatSheet: `import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyWebhook(rawBody: Buffer, sigHeader: string, secret: string) {
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(sigHeader, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}`,
    alternatives: [
      { idOrName: 'kafka', contrast: 'Pull-based internal event log; webhooks are push-based across organization boundaries.' },
    ],
    flashcards: [
      {
        question: 'Why must webhook HMAC verification use the raw unparsed request body and `timingSafeEqual`?',
        answer: 'Re-serializing parsed JSON can alter whitespace or key order and break the hash. `timingSafeEqual` prevents timing side-channel attacks that leak valid signature bytes.',
        hint: 'JSON whitespace & timing attacks.',
      },
    ],
    quiz: {
      scenario: 'Your Stripe webhook handler generates a PDF invoice and emails it synchronously before returning `200 OK`. During a traffic spike, Stripe keeps retrying and users get 4 duplicate emails. Why?',
      options: [
        'Stripe uses UDP for webhooks',
        'Slow processing exceeded Stripe’s webhook timeout, triggering retries without event-ID deduplication',
        'HMAC signatures expire after 100 milliseconds',
        'HTTP 200 triggers an automatic retry',
      ],
      correctIndex: 1,
      explanation: 'Verify signature, record `event.id` idempotently, push work to a background queue, and return `200 OK` within milliseconds.',
    },
  },
  {
    id: 'trpc',
    name: 'tRPC',
    category: 'apis',
    tagline: 'End-to-end typesafe RPC APIs for TypeScript monorepos with zero codegen.',
    tier: 'Industry Standard',
    officialUrl: 'https://trpc.io/docs',
    tags: ['typescript', 'rpc', 'zod', 'monorepo', 'nextjs'],
    mentalModel:
      'Shares only TypeScript type definitions (`import type { AppRouter }`) between server and client—so input schemas (Zod) and procedure return types propagate instantly into frontend autocomplete with zero OpenAPI/GraphQL codegen.',
    architectureSummary: 'HTTP/batch RPC router with Zod runtime validation + TypeScript type inference.',
    scalingModel: 'Standard stateless HTTP/edge functions; request batching reduces round trips.',
    whenToUse: [
      'Full-stack TypeScript monorepos (Next.js, Vite + Node/Hono) where your team owns both client and server.',
    ],
    gotchas: [
      'Not suitable for public third-party APIs or non-TypeScript mobile/backend consumers (use OpenAPI/REST or gRPC there).',
      'Always validate inputs with Zod/Valibot—TypeScript types vanish at runtime!',
    ],
    keyPrimitives: ['AppRouter Type Export', 'Zod Input Validation', 'Middleware Context', 'Request Batching'],
    cheatSheetTitle: 'Typed Procedure with Zod Validation',
    cheatSheetLang: 'typescript',
    cheatSheet: `export const appRouter = router({
  createTask: protectedProcedure
    .input(z.object({ title: z.string().min(1).max(120) }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.task.create({ data: { title: input.title, userId: ctx.user.id } });
    }),
});
export type AppRouter = typeof appRouter;`,
    alternatives: [
      { idOrName: 'graphql', contrast: 'Language-agnostic schema for multi-platform clients.' },
      { idOrName: 'rest-openapi', contrast: 'Public, cacheable HTTP contract for external integrators.' },
    ],
    flashcards: [
      {
        question: 'Why does tRPC still require Zod (or similar schema validators) if TypeScript already checks types?',
        answer: 'TypeScript types are erased at compile time and cannot validate untrusted runtime JSON coming over the network. Zod enforces runtime validation AND infers the TS type.',
        hint: 'Compile-time erasure vs runtime boundary.',
      },
    ],
    quiz: {
      scenario: 'Your partner company wants to integrate with your API from a Python backend and a Swift iOS app. Why is tRPC a poor fit for that external API?',
      options: [
        'tRPC cannot run over HTTPS',
        'tRPC relies on sharing TypeScript compiler types directly rather than a language-agnostic contract like OpenAPI or Protobuf',
        'tRPC does not support JSON payloads',
        'tRPC cannot validate strings',
      ],
      correctIndex: 1,
      explanation: 'tRPC shines inside TypeScript full-stack monorepos. For polyglot external consumers, expose REST+OpenAPI or gRPC.',
    },
  },
  {
    id: 'stripe',
    name: 'Stripe API',
    category: 'apis',
    tagline: 'Developer-first payments, subscriptions, Checkout, and Connect marketplace API.',
    tier: 'Core Essential',
    officialUrl: 'https://docs.stripe.com/api',
    tags: ['payments', 'billing', 'subscriptions', 'webhooks', 'checkout'],
    mentalModel:
      'Separates client card tokenization (Stripe Elements / Checkout—so raw PANs never touch your server) from server-side PaymentIntents, Subscription state machines, and asynchronous webhook confirmations.',
    architectureSummary: 'Client tokenization (PCI SAQ-A) + PaymentIntents + Idempotent REST + Webhooks.',
    scalingModel: 'Fully managed payment ledger; your server syncs entitlement via webhooks.',
    whenToUse: [
      'SaaS subscriptions, one-time checkout, usage-based billing, and multi-sided marketplaces (Connect).',
    ],
    gotchas: [
      'Never grant paid entitlements solely from the client Checkout `success_url` redirect—users can close the tab or spoof URLs. Rely on `checkout.session.completed` / `invoice.paid` webhooks.',
      'Pass `idempotencyKey` on server-side charges/refunds to avoid double-billing on retries.',
      'Keep raw card numbers off your servers entirely to stay in the lightest PCI compliance tier (SAQ-A).',
    ],
    keyPrimitives: ['PaymentIntent', 'Stripe Checkout / Elements', 'Webhook Signature', 'Customer Portal', 'Idempotency Key'],
    cheatSheetTitle: 'Create Checkout Session (Server)',
    cheatSheetLang: 'typescript',
    cheatSheet: `const session = await stripe.checkout.sessions.create({
  mode: 'subscription',
  line_items: [{ price: 'price_pro_monthly', quantity: 1 }],
  client_reference_id: user.id,
  success_url: 'https://app.example.com/billing?status=success',
  cancel_url: 'https://app.example.com/billing',
}, { idempotencyKey: \`checkout_\${user.id}_\${cartVersion}\` });`,
    alternatives: [
      { idOrName: 'webhooks', contrast: 'Stripe heavily relies on verified webhooks as the source of truth for async payment states.' },
    ],
    flashcards: [
      {
        question: 'Why must you NEVER activate a user’s subscription inside the Stripe Checkout `success_url` route handler alone?',
        answer: 'The user’s browser might crash/close before hitting `success_url`, or someone might visit the URL directly. Always verify and fulfill on the signed `checkout.session.completed` / `invoice.paid` webhook.',
        hint: 'Browser redirect vs server-to-server webhook truth.',
      },
    ],
    quiz: {
      scenario: 'A SaaS app unlocks Pro features as soon as the user lands on `/thank-you?session_id=...` without checking Stripe webhooks or verifying the session server-side. What is the risk?',
      options: [
        'Stripe will revoke the API key after 10 redirects',
        'Users who close the tab before redirect never get provisioned, and unverified/unpaid async methods may be falsely granted',
        'PCI DSS requires storing CVV in Postgres',
        'Subscriptions cannot renew without client redirects',
      ],
      correctIndex: 1,
      explanation: 'Always treat verified server-side webhooks (`checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`) as the authoritative state source.',
    },
  },
  {
    id: 'twilio-resend',
    name: 'Twilio & Resend (Comms APIs)',
    category: 'apis',
    tagline: 'Programmable SMS/Voice (Twilio) and transactional email delivery (Resend / SendGrid).',
    tier: 'Industry Standard',
    officialUrl: 'https://resend.com/docs',
    tags: ['email', 'sms', 'spf', 'dkim', 'dmarc', 'notifications'],
    mentalModel:
      'Abstracts carrier telecom networks (Twilio) and SMTP reputation/deliverability infrastructure (Resend/SendGrid/SES) behind simple REST APIs and delivery-status webhooks.',
    architectureSummary: 'REST send API + DNS domain authentication (SPF, DKIM, DMARC) + bounce webhooks.',
    scalingModel: 'Send via async background queues; separate transactional vs marketing sending domains/IPs.',
    whenToUse: [
      'OTPs, password resets, receipts, SMS alerts, and automated voice/WhatsApp workflows.',
    ],
    gotchas: [
      'Missing SPF, DKIM, or DMARC DNS records sends transactional emails straight to spam.',
      'US SMS A2P 10DLC carrier registration is mandatory—unregistered numbers get blocked by carriers.',
      'Handle bounce & complaint webhooks to suppress dead addresses and protect sender reputation.',
    ],
    keyPrimitives: ['SPF / DKIM / DMARC', 'Transactional vs Marketing Subdomains', 'Bounce Suppression', 'A2P 10DLC'],
    cheatSheetTitle: 'Transactional Email via Resend',
    cheatSheetLang: 'typescript',
    cheatSheet: `await resend.emails.send({
  from: 'Auth <no-reply@mail.example.com>',
  to: [user.email],
  subject: 'Verify your login code',
  html: '<p>Your code is <strong>482910</strong> (expires in 10m).</p>',
  headers: { 'X-Entity-Ref-ID': requestId }, // Prevents Gmail threading
});`,
    alternatives: [
      { idOrName: 'webhooks', contrast: 'Delivery, bounce, and inbound SMS replies all arrive asynchronously via webhooks.' },
    ],
    flashcards: [
      {
        question: 'Why should marketing newsletters use a separate subdomain (e.g. `news.example.com`) from transactional emails (`mail.example.com`)?',
        answer: 'To isolate sender reputation: if marketing campaigns receive spam complaints, transactional password resets and receipts on the other subdomain stay deliverable.',
        hint: 'Domain reputation isolation.',
      },
    ],
    quiz: {
      scenario: 'Your password-reset emails suddenly land in Gmail spam folders after launching a cold outreach campaign from `@example.com`. What two controls prevent this?',
      options: [
        'Use HTTP GET for SMTP and remove Subject lines',
        'Configure SPF/DKIM/DMARC properly and isolate marketing vs transactional email on separate subdomains',
        'Increase font size in HTML templates',
        'Send emails synchronously inside the login HTTP handler',
      ],
      correctIndex: 1,
      explanation: 'Domain authentication (SPF/DKIM/DMARC) proves sender identity, and isolating marketing vs transactional subdomains protects critical auth mail reputation.',
    },
  },
];
