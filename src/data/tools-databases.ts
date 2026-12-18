import type { ToolEntry } from '../types';

export const DATABASE_TOOLS: ToolEntry[] = [
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    category: 'databases',
    tagline: 'Advanced open-source object-relational database with MVCC and JSONB.',
    tier: 'Core Essential',
    officialUrl: 'https://www.postgresql.org/docs/',
    tags: ['sql', 'acid', 'relational', 'jsonb', 'pgvector', 'mvcc'],
    mentalModel:
      'Stores data in heap tables protected by Multi-Version Concurrency Control (MVCC), so readers never block writers and writers never block readers. Extensible via indexing engines (B-Tree, GIN, GiST, HNSW via pgvector).',
    architectureSummary: 'Single primary writer with WAL streaming read replicas; MVCC row versioning.',
    scalingModel: 'Vertical scaling first; read replicas + connection pooler (PgBouncer); Citus/partitioning for massive tables.',
    whenToUse: [
      'Default choice for transactional web backends requiring ACID guarantees.',
      'Mixed relational + semi-structured JSONB workloads.',
      'Full-text search, geospatial (PostGIS), and small-to-medium vector similarity (pgvector).',
    ],
    gotchas: [
      'Each connection forks an OS process (~5-10 MB RAM); use PgBouncer or Supavisor in serverless apps.',
      'MVCC leaves dead tuples after updates/deletes; autovacuum must keep up to avoid table bloat and XID wraparound.',
      'Unindexed foreign keys slow down parent deletes and cascading updates.',
    ],
    keyPrimitives: ['MVCC', 'WAL (Write-Ahead Log)', 'B-Tree & GIN Indexes', 'JSONB', 'CTE & Window Functions', 'EXPLAIN ANALYZE'],
    cheatSheetTitle: 'Index, JSONB Query & Query Plan Inspection',
    cheatSheetLang: 'sql',
    cheatSheet: `-- Inspect actual execution timing & index usage
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, profile->>'plan' AS plan
FROM users
WHERE profile @> '{"active": true}'
  AND created_at >= NOW() - INTERVAL '7 days';

-- Create non-blocking GIN index on JSONB
CREATE INDEX CONCURRENTLY idx_users_profile_gin
  ON users USING GIN (profile);`,
    alternatives: [
      { idOrName: 'mysql', contrast: 'Simpler replication & clustered PK index, fewer advanced types/index engines.' },
      { idOrName: 'mongodb', contrast: 'Document-first horizontal sharding, weaker multi-document relational joins.' },
      { idOrName: 'sqlite', contrast: 'Embedded single-file DB with zero network hops; single-writer limit.' },
    ],
    flashcards: [
      {
        question: 'Why does PostgreSQL need VACUUM / autovacuum?',
        answer: 'MVCC keeps old row versions (dead tuples) on disk when rows are updated or deleted so concurrent transactions see a consistent snapshot. VACUUM reclaims dead tuple space and freezes old transaction IDs to prevent wraparound.',
        hint: 'Think about MVCC row snapshots and transaction ID wraparound.',
      },
      {
        question: 'Which index type should you choose for JSONB containment (@>) or array queries in Postgres?',
        answer: 'A GIN (Generalized Inverted Index), ideally built with CREATE INDEX CONCURRENTLY in production so writes are not locked.',
        hint: 'Not B-Tree — starts with G.',
      },
    ],
    quiz: {
      scenario: 'Your serverless API opens 400 short-lived PostgreSQL connections per second during traffic spikes and starts hitting "too many clients already". What is the standard architectural fix?',
      options: [
        'Disable MVCC in postgresql.conf',
        'Put a transaction-mode connection pooler (like PgBouncer) in front of Postgres',
        'Switch all B-Tree indexes to Hash indexes',
        'Increase autovacuum_max_workers to 400',
      ],
      correctIndex: 1,
      explanation: 'Postgres allocates a dedicated backend process per connection. Transaction-mode pooling (PgBouncer / RDS Proxy / Supavisor) multiplexes hundreds of serverless connections onto a small pool of real DB connections.',
    },
  },
  {
    id: 'mysql',
    name: 'MySQL',
    category: 'databases',
    tagline: 'Ubiquitous relational database built around the InnoDB clustered storage engine.',
    tier: 'Core Essential',
    officialUrl: 'https://dev.mysql.com/doc/',
    tags: ['sql', 'innodb', 'relational', 'acid', 'oltp'],
    mentalModel:
      'InnoDB stores table rows physically ordered inside the primary key B+Tree (clustered index). Secondary indexes store the primary key value as a pointer, making compact sequential primary keys (like BIGINT or UUIDv7) critical for performance.',
    architectureSummary: 'Threaded server + InnoDB buffer pool, redo/undo logs, binlog replication.',
    scalingModel: 'Read replicas via binlog; Vitess / PlanetScale for horizontal sharding.',
    whenToUse: [
      'High-throughput OLTP read/write workloads with primary-key lookups.',
      'Managed ecosystems (AWS RDS/Aurora, PlanetScale, Vitess) and legacy CMS/SaaS stacks.',
    ],
    gotchas: [
      'Random UUIDv4 primary keys cause severe InnoDB page splitting and buffer pool fragmentation.',
      'UTF8 in older MySQL configs was 3-byte utf8mb3 (breaking emojis); always verify utf8mb4.',
      'DDL statements like ALTER TABLE historically locked tables unless using ALGORITHM=INSTANT or gh-ost.',
    ],
    keyPrimitives: ['InnoDB Clustered Index', 'Buffer Pool', 'Binlog', 'utf8mb4', 'Vitess'],
    cheatSheetTitle: 'InnoDB Table & Replication Status Check',
    cheatSheetLang: 'sql',
    cheatSheet: `CREATE TABLE orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  total_cents INT NOT NULL,
  KEY idx_orders_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SHOW ENGINE INNODB STATUS;`,
    alternatives: [
      { idOrName: 'postgresql', contrast: 'Richer SQL features, heap tables, better JSONB & CTE planner.' },
      { idOrName: 'sqlite', contrast: 'In-process embedded SQL without a separate database server daemon.' },
    ],
    flashcards: [
      {
        question: 'Why do random UUIDv4 primary keys hurt MySQL InnoDB write performance more than in Postgres?',
        answer: 'InnoDB clusters rows physically by primary key order. Random UUIDv4 inserts land in arbitrary B+Tree pages, causing frequent page splits, random disk I/O, and bloated secondary indexes (since secondary indexes store the PK).',
        hint: 'Clustered index vs heap table.',
      },
    ],
    quiz: {
      scenario: 'You notice secondary indexes on a 200M-row MySQL InnoDB table are unexpectedly huge and inserts are thrashing disk I/O. The primary key is a CHAR(36) UUIDv4. Why?',
      options: [
        'InnoDB does not support CHAR columns in indexes',
        'InnoDB stores the clustered primary key inside every secondary index and inserts randomly into the PK B+Tree',
        'MySQL disables the buffer pool when CHAR(36) is used',
        'UUIDv4 automatically disables ACID transactions',
      ],
      correctIndex: 1,
      explanation: 'In InnoDB, every secondary index leaf stores the primary key value, and random PKs fragment the clustered B+Tree. Sequential keys (AUTO_INCREMENT, ULID, or binary UUIDv7) fix this.',
    },
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    category: 'databases',
    tagline: 'In-process, zero-configuration, single-file ACID SQL engine.',
    tier: 'Core Essential',
    officialUrl: 'https://www.sqlite.org/docs.html',
    tags: ['sql', 'embedded', 'wal', 'edge', 'turso', 'litestream'],
    mentalModel:
      'Runs inside your application process with zero network latency—every query is a direct function call reading a single cross-platform file. Enabling WAL (Write-Ahead Logging) allows concurrent readers alongside a single writer.',
    architectureSummary: 'Embedded library reading/writing a single .db file + -wal/-shm sidecars.',
    scalingModel: 'Enormous single-node read throughput; replicate globally with Turso (libSQL) or Litestream to S3.',
    whenToUse: [
      'Single-node web apps, local-first desktop/mobile apps, CLI tools, and fast test suites.',
      'Read-heavy edge deployments using libSQL/Turso or LiteFS.',
    ],
    gotchas: [
      'Only one write transaction can occur at a time; enable PRAGMA journal_mode=WAL and busy_timeout.',
      'Never place an SQLite file on a network filesystem (NFS/EFS) because file locking is unreliable.',
      'Not suited for multi-region concurrent write-heavy applications without a coordinator.',
    ],
    keyPrimitives: ['PRAGMA journal_mode=WAL', 'busy_timeout', 'Single-Writer Lock', 'libSQL / Turso', 'Litestream'],
    cheatSheetTitle: 'Production SQLite Pragmas',
    cheatSheetLang: 'sql',
    cheatSheet: `PRAGMA journal_mode = WAL;          -- Concurrent reads during writes
PRAGMA synchronous = NORMAL;        -- Safe & fast in WAL mode
PRAGMA busy_timeout = 5000;         -- Wait 5s instead of instant SQLITE_BUSY
PRAGMA foreign_keys = ON;           -- Enforce FK constraints (off by default!)`,
    alternatives: [
      { idOrName: 'postgresql', contrast: 'Client-server DB supporting concurrent multi-writer workloads.' },
      { idOrName: 'redis', contrast: 'In-memory key-value structures with TTL, not relational disk tables.' },
    ],
    flashcards: [
      {
        question: 'Which two PRAGMAs are essential when using SQLite in a multi-request web server?',
        answer: 'PRAGMA journal_mode = WAL (allows readers to proceed concurrently with a writer) and PRAGMA busy_timeout = 5000 (waits briefly on write lock contention instead of failing immediately with SQLITE_BUSY). Also PRAGMA foreign_keys = ON.',
        hint: 'Concurrency mode and lock wait time.',
      },
    ],
    quiz: {
      scenario: 'Your Node.js app uses SQLite and enforces foreign keys in tests, yet deleting a parent user row in production leaves orphaned child rows without error. What happened?',
      options: [
        'SQLite does not support FOREIGN KEY syntax',
        'SQLite disables foreign key enforcement by default on every new connection unless PRAGMA foreign_keys = ON is executed',
        'WAL mode disables foreign keys',
        'Foreign keys only work on INTEGER PRIMARY KEY columns',
      ],
      correctIndex: 1,
      explanation: 'For backwards compatibility, SQLite parses FOREIGN KEY constraints but does not enforce them unless PRAGMA foreign_keys = ON is set per connection.',
    },
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    category: 'databases',
    tagline: 'Document database storing flexible BSON records with built-in sharding.',
    tier: 'Core Essential',
    officialUrl: 'https://www.mongodb.com/docs/',
    tags: ['nosql', 'document', 'bson', 'aggregation', 'atlas'],
    mentalModel:
      'Models entities as self-contained BSON documents grouped in collections, optimizing for locality (one read fetches an entire aggregate object) and horizontal scaling via replica sets and shard keys.',
    architectureSummary: 'Replica sets (Primary + Secondaries via oplog) + optional mongos sharded clusters.',
    scalingModel: 'Horizontal sharding across nodes using a chosen shard key; Atlas Search for Lucene.',
    whenToUse: [
      'Catalogs, CMS content, event payloads, or hierarchical documents read/written as a unit.',
      'Rapidly evolving schemas where polymorphic shapes live in one collection.',
    ],
    gotchas: [
      '16 MB hard limit per BSON document—unbounded embedded arrays will break writes.',
      'Frequent $lookup joins usually signal you are forcing relational data into a document model.',
      'A poorly chosen shard key (e.g., monotonic timestamp) creates write hotspots on one shard.',
    ],
    keyPrimitives: ['BSON', 'Replica Set & Oplog', 'Aggregation Pipeline', 'Shard Key', 'Compound Index (ESR Rule)'],
    cheatSheetTitle: 'Aggregation Pipeline & Compound Index',
    cheatSheetLang: 'javascript',
    cheatSheet: `// ESR rule: Equality -> Sort -> Range
db.events.createIndex({ tenantId: 1, createdAt: -1, status: 1 });

db.orders.aggregate([
  { $match: { status: "paid", tenantId: "t_42" } },
  { $group: { _id: "$currency", total: { $sum: "$amount" } } },
  { $sort: { total: -1 } }
]);`,
    alternatives: [
      { idOrName: 'postgresql', contrast: 'Use Postgres JSONB if you still rely heavily on joins and strict schemas.' },
      { idOrName: 'dynamodb', contrast: 'Serverless AWS key-value/wide-column store with single-digit ms predictable latency.' },
    ],
    flashcards: [
      {
        question: 'What is the ESR rule when designing MongoDB compound indexes?',
        answer: 'Order index fields as Equality matches first, Sort fields second, and Range filters last ($gt, $lt, $in) to minimize index scan overhead and avoid in-memory sorts.',
        hint: 'E-S-R stands for three query clause types.',
      },
    ],
    quiz: {
      scenario: 'A social app embeds every user comment inside the Post document array. Viral posts now fail to accept new comments. What MongoDB limit was hit?',
      options: [
        'Maximum 1,000 documents per collection',
        '16 MB maximum BSON document size limit',
        'Replica set oplog window of 5 minutes',
        'Aggregation pipeline 10-stage cap',
      ],
      correctIndex: 1,
      explanation: 'MongoDB enforces a strict 16 MB BSON document limit. Unbounded one-to-many growth (comments, logs) should be modeled as separate documents referencing postId.',
    },
  },
  {
    id: 'redis',
    name: 'Redis',
    category: 'databases',
    tagline: 'Ultra-fast in-memory data structure store for caching, locks, and streams.',
    tier: 'Core Essential',
    officialUrl: 'https://redis.io/docs/latest/',
    tags: ['cache', 'in-memory', 'pub-sub', 'rate-limiting', 'valkey', 'ttl'],
    mentalModel:
      'Executes commands atomically on a single-threaded event loop directly in RAM, offering rich data structures (Strings, Hashes, Sorted Sets, HyperLogLog, Streams) with native key TTL expiration.',
    architectureSummary: 'In-memory single-threaded command loop; RDB snapshots & AOF append-only logs; Cluster hash slots (16,384).',
    scalingModel: 'Vertical RAM + Read Replicas + Redis Cluster sharding across 16,384 hash slots.',
    whenToUse: [
      'Sub-millisecond caching (cache-aside), session storage, and API rate limiting.',
      'Leaderboards (Sorted Sets), distributed locks (Redlock/SET NX PX), and real-time Pub/Sub.',
    ],
    gotchas: [
      'Single-threaded execution means O(N) commands like KEYS * or huge HGETALL block all clients—use SCAN.',
      'Memory exhaustion triggers eviction policy (allkeys-lru vs noeviction); configure maxmemory-policy intentionally.',
      'Cache stampedes occur when hot keys expire simultaneously; use jittered TTLs or single-flight locks.',
    ],
    keyPrimitives: ['SET NX PX', 'TTL & Eviction Policies', 'Sorted Sets (ZSET)', 'SCAN vs KEYS', 'RDB vs AOF', 'Streams'],
    cheatSheetTitle: 'Atomic Rate Limit & Lock Primitives',
    cheatSheetLang: 'bash',
    cheatSheet: `# Atomic distributed lock with 10s lease
SET lock:order:123 "worker-uuid" NX PX 10000

# Leaderboard via Sorted Set
ZADD leaderboard 2450 "player:ada"
ZREVRANGE leaderboard 0 9 WITHSCORES

# Safe cursor-based key scan (never KEYS *)
SCAN 0 MATCH session:* COUNT 100`,
    alternatives: [
      { idOrName: 'memcached', contrast: 'Simpler multi-threaded key-value cache; lacks persistence and rich structures.' },
      { idOrName: 'kafka', contrast: 'Durable disk-backed event log for long-term replayable streaming.' },
    ],
    flashcards: [
      {
        question: 'Why should you never run KEYS * on a production Redis instance?',
        answer: 'Redis processes commands sequentially on a single thread. KEYS * scans the entire keyspace in O(N), blocking all other client requests until it finishes. Use incremental SCAN instead.',
        hint: 'Single-threaded event loop.',
      },
    ],
    quiz: {
      scenario: 'You store user session tokens in Redis AND also use Redis for a BullMQ background job queue on the same instance with maxmemory-policy=allkeys-lru. Under memory pressure, jobs randomly vanish. Why?',
      options: [
        'Redis deletes keys older than 1 hour automatically',
        'allkeys-lru evicts any key—including persistent queue keys—when RAM fills up',
        'BullMQ is incompatible with Redis Sorted Sets',
        'AOF persistence clears keys on background rewrite',
      ],
      correctIndex: 1,
      explanation: 'Never share a volatile cache policy (allkeys-lru) with durable queue/state data. Separate instances or use volatile-lru (evicting only keys with TTL) or noeviction for queues.',
    },
  },
  {
    id: 'dynamodb',
    name: 'Amazon DynamoDB',
    category: 'databases',
    tagline: 'Fully managed serverless key-value and wide-column NoSQL database.',
    tier: 'Industry Standard',
    officialUrl: 'https://docs.aws.amazon.com/dynamodb/',
    tags: ['aws', 'nosql', 'serverless', 'single-table', 'gsi'],
    mentalModel:
      'Partitions data by hashing the Partition Key (PK) across storage nodes and sorts items within a partition by Sort Key (SK). Guarantees single-digit millisecond latency at virtually any scale—if you design access patterns upfront.',
    architectureSummary: 'Managed multi-AZ storage partitions with Paxos consensus + DynamoDB Streams.',
    scalingModel: 'On-demand (auto-scales RCU/WCU) or Provisioned capacity; Global Tables for active-active multi-region.',
    whenToUse: [
      'Serverless AWS workloads needing predictable sub-10ms latency at massive scale.',
      'Known, fixed access patterns (user profiles, shopping carts, IoT time-series, session state).',
    ],
    gotchas: [
      'Ad-hoc queries without an index force a Scan (reads every item in the table—slow and expensive).',
      '1 MB limit per Query/Scan response (paginated via LastEvaluatedKey) and 400 KB max item size.',
      'Hot partition keys (e.g., all writes hitting PK="GLOBAL") throttle throughput even if table capacity is high.',
    ],
    keyPrimitives: ['Partition Key (PK) & Sort Key (SK)', 'GSI / LSI', 'Query vs Scan', 'RCU / WCU', 'DynamoDB Streams', 'Single-Table Design'],
    cheatSheetTitle: 'Single-Table Query Pattern (AWS SDK v3)',
    cheatSheetLang: 'typescript',
    cheatSheet: `await docClient.send(new QueryCommand({
  TableName: "AppTable",
  KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
  ExpressionAttributeValues: {
    ":pk": "USER#42",
    ":prefix": "ORDER#2026-",
  },
  ScanIndexForward: false, // newest first
  Limit: 20,
}));`,
    alternatives: [
      { idOrName: 'mongodb', contrast: 'Rich ad-hoc queries & aggregation pipelines without strict upfront access-pattern modeling.' },
      { idOrName: 'firestore', contrast: 'Google Cloud document DB with built-in real-time client listeners & offline sync.' },
    ],
    flashcards: [
      {
        question: 'What is the critical performance difference between DynamoDB Query and Scan?',
        answer: 'Query jumps directly to a specific Partition Key (and optional Sort Key range) in O(log n) / O(result size). Scan reads every single item across all partitions in the entire table, consuming huge RCU and latency.',
        hint: 'Partition key lookup vs full table read.',
      },
    ],
    quiz: {
      scenario: 'A DynamoDB table has 10,000 provisioned WCUs, yet writes for a flash-sale item with PK="PRODUCT#iphone" start throwing ProvisionedThroughputExceededException. Why?',
      options: [
        'DynamoDB cannot handle more than 1,000 writes per second total',
        'A single physical partition has a ~1,000 WCU / 3,000 RCU ceiling, creating a hot partition key',
        'Sort keys are missing on the item',
        'DynamoDB Streams disables adaptive capacity',
      ],
      correctIndex: 1,
      explanation: 'Even with high table capacity, a single partition key maps to one physical partition (~1,000 WCU limit). Shard hot keys with a random suffix (e.g., PRODUCT#iphone#0..9).',
    },
  },
  {
    id: 'supabase',
    name: 'Supabase',
    category: 'databases',
    tagline: 'Open-source Postgres developer platform with Auth, Realtime, Storage & Edge Functions.',
    tier: 'Industry Standard',
    officialUrl: 'https://supabase.com/docs',
    tags: ['postgres', 'baas', 'rls', 'auth', 'realtime', 'pgvector'],
    mentalModel:
      'Wraps standard PostgreSQL with PostgREST (auto-generated REST/JS APIs), GoTrue Auth, Supavisor connection pooling, and Row-Level Security (RLS) so browsers can safely query Postgres directly.',
    architectureSummary: 'Managed Postgres + PostgREST + GoTrue + Realtime Elixir server + Kong gateway.',
    scalingModel: 'Compute tier upgrades + Supavisor pooling + read replicas.',
    whenToUse: [
      'Full-stack apps wanting rapid BaaS velocity without vendor lock-in away from SQL.',
      'AI/RAG apps combining relational tables with pgvector embeddings in one DB.',
    ],
    gotchas: [
      'Forgetting to enable Row-Level Security (RLS) on a public schema table exposes data via the anon key.',
      'RLS policies that call functions per row without indexing policy columns (e.g. user_id) can tank query speed.',
      'Never expose the service_role key in client-side code—it bypasses all RLS.',
    ],
    keyPrimitives: ['Row-Level Security (RLS)', 'PostgREST', 'anon vs service_role key', 'Supavisor', 'Realtime Postgres Changes'],
    cheatSheetTitle: 'Row-Level Security Policy',
    cheatSheetLang: 'sql',
    cheatSheet: `ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own notes"
ON notes FOR ALL
TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);`,
    alternatives: [
      { idOrName: 'firebase-firestore', contrast: 'NoSQL document model with offline-first mobile SDKs; less relational querying.' },
      { idOrName: 'neon', contrast: 'Pure serverless Postgres with instant branching; bring your own auth/API layer.' },
    ],
    flashcards: [
      {
        question: 'Why is wrapping auth.uid() inside (SELECT auth.uid()) recommended in Supabase RLS policies?',
        answer: 'Wrapping auth.uid() in a scalar subselect lets the Postgres query planner cache the value once per statement (initPlan) instead of re-evaluating the function for every row.',
        hint: 'Per-row evaluation vs per-statement caching.',
      },
    ],
    quiz: {
      scenario: 'You create a new `invoices` table in Supabase public schema and query it from the frontend with the `anon` key, getting all customers’ rows back. What is missing?',
      options: [
        'You forgot to switch from REST to GraphQL',
        'Row-Level Security (RLS) is disabled on the `invoices` table',
        'The table lacks a created_at timestamp',
        'Supavisor is running in session mode',
      ],
      correctIndex: 1,
      explanation: 'New Postgres tables have RLS disabled by default. In Supabase, enabling RLS denies all anon/authenticated access until explicit policies are added.',
    },
  },
  {
    id: 'firebase-firestore',
    name: 'Cloud Firestore',
    category: 'databases',
    tagline: 'Serverless NoSQL document database with live client sync and offline persistence.',
    tier: 'Industry Standard',
    officialUrl: 'https://firebase.google.com/docs/firestore',
    tags: ['firebase', 'nosql', 'realtime', 'mobile', 'gcp', 'security-rules'],
    mentalModel:
      'Stores documents inside hierarchical collections and subcollections. Clients subscribe to queries directly over WebSockets/gRPC, receiving incremental deltas and caching data locally for offline writes.',
    architectureSummary: 'Multi-region Google Spanner-backed document store + declarative Security Rules.',
    scalingModel: 'Auto-scales seamlessly; query latency depends only on result set size, not collection size.',
    whenToUse: [
      'Collaborative web/mobile apps requiring real-time UI sync and offline-first UX.',
      'Rapid mobile/web MVPs paired with Firebase Auth.',
    ],
    gotchas: [
      'Billing is per document read/write/delete—real-time listeners on broad collections can rack up unexpected read costs.',
      'No native SQL JOINs or multi-field inequality filters without composite indexes.',
      'Security Rules do NOT act as filters: a query fails entirely unless its constraints match the rule conditions.',
    ],
    keyPrimitives: ['Collections & Subcollections', 'onSnapshot() Listeners', 'Security Rules', 'Composite Indexes', 'Offline Persistence'],
    cheatSheetTitle: 'Firestore Query & Security Rule',
    cheatSheetLang: 'javascript',
    cheatSheet: `// Client real-time listener (scoped with limit!)
const q = query(
  collection(db, "rooms", roomId, "messages"),
  orderBy("createdAt", "desc"),
  limit(50)
);
const unsubscribe = onSnapshot(q, (snap) => {
  const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
});`,
    alternatives: [
      { idOrName: 'supabase', contrast: 'Full Postgres SQL joins, aggregations, and RLS without document read pricing.' },
      { idOrName: 'dynamodb', contrast: 'Predictable AWS key-value latency, but no built-in mobile offline sync or live listeners.' },
    ],
    flashcards: [
      {
        question: 'What does "Firestore Security Rules are not filters" mean?',
        answer: 'If a Security Rule restricts reads to `where ownerId == request.auth.uid`, a client query for the whole collection without `.where("ownerId", "==", uid)` will be rejected with PERMISSION_DENIED rather than returning only the user’s docs.',
        hint: 'Client query must prove it obeys the rule.',
      },
    ],
    quiz: {
      scenario: 'Your Firestore rule says `allow read: if resource.data.teamId == request.auth.token.teamId;`. Your frontend calls `getDocs(collection(db, "tasks"))` expecting only the user’s team tasks, but gets `Missing or insufficient permissions`. Why?',
      options: [
        'Firestore requires SQL WHERE clauses',
        'Firestore Security Rules are not filters; the client query itself must include `where("teamId", "==", teamId)`',
        'getDocs() bypasses authentication tokens',
        'Subcollections cannot use resource.data',
      ],
      correctIndex: 1,
      explanation: 'Firestore evaluates rules statically against the query constraints before reading documents. The query must narrow results to match the rule.',
    },
  },
  {
    id: 'neon',
    name: 'Neon (Serverless Postgres)',
    category: 'databases',
    tagline: 'Serverless PostgreSQL with separated storage/compute, scale-to-zero, and Git-like branching.',
    tier: 'Industry Standard',
    officialUrl: 'https://neon.tech/docs',
    tags: ['postgres', 'serverless', 'branching', 'edge', 'http-driver'],
    mentalModel:
      'Decouples stateless Postgres compute nodes from a distributed copy-on-write page store (Pageserver + Safekeepers). That enables instant database branches for PR previews and scale-to-zero when idle.',
    architectureSummary: 'Stateless Postgres compute + multi-AZ WAL Safekeepers + copy-on-write Pageserver.',
    scalingModel: 'Autoscaling compute CUs + read replicas + serverless HTTP/WebSocket driver for edge runtimes.',
    whenToUse: [
      'Serverless/edge deployments (Vercel, Cloudflare Workers) using `@neondatabase/serverless`.',
      'CI/CD workflows needing isolated per-PR database branches in seconds.',
    ],
    gotchas: [
      'Scale-to-zero adds a ~300-800ms cold start on the first query after idle suspension.',
      'Edge runtimes without raw TCP sockets must use the HTTP/WebSocket serverless driver.',
    ],
    keyPrimitives: ['Storage/Compute Separation', 'Copy-on-Write Branching', 'Scale-to-Zero', 'HTTP/WS Driver', 'Read Replicas'],
    cheatSheetTitle: 'Edge-Compatible Serverless Query',
    cheatSheetLang: 'typescript',
    cheatSheet: `import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);
const rows = await sql\`
  SELECT id, title FROM posts WHERE published = true LIMIT 10
\`;`,
    alternatives: [
      { idOrName: 'supabase', contrast: 'Full BaaS suite (Auth, Storage, Realtime) vs Neon’s pure serverless Postgres & branching.' },
      { idOrName: 'postgresql', contrast: 'Self-hosted or RDS Postgres with coupled disk and always-on compute.' },
    ],
    flashcards: [
      {
        question: 'How does Neon create a database branch in ~1 second without copying gigabytes of data?',
        answer: 'Its custom Pageserver uses copy-on-write storage: a branch shares existing data pages with its parent at a specific LSN (Log Sequence Number) and only writes deltas.',
        hint: 'Copy-on-write pages + LSN.',
      },
    ],
    quiz: {
      scenario: 'Why can you query Neon from a Cloudflare Worker (which historically lacked raw TCP connections) using `@neondatabase/serverless`?',
      options: [
        'Neon compiles Postgres into WebAssembly inside the worker',
        'Neon proxies SQL queries over HTTPS fetch() or WebSockets to its serverless driver proxy',
        'Cloudflare Workers convert SQL into REST automatically',
        'Neon disables TLS encryption for edge workers',
      ],
      correctIndex: 1,
      explanation: 'The `@neondatabase/serverless` driver tunnels Postgres wire protocol over WebSockets or executes single queries via HTTPS `fetch()`, bypassing raw TCP limits.',
    },
  },
  {
    id: 'clickhouse',
    name: 'ClickHouse',
    category: 'databases',
    tagline: 'Blazing-fast columnar OLAP database for real-time analytics and logs.',
    tier: 'Specialized',
    officialUrl: 'https://clickhouse.com/docs',
    tags: ['olap', 'columnar', 'analytics', 'logs', 'time-series'],
    mentalModel:
      'Stores each column contiguously on disk (instead of row-by-row), compresses columns aggressively, and executes vectorized SIMD aggregations across billions of rows in milliseconds.',
    architectureSummary: 'MergeTree family engines sorting immutable data parts asynchronously in background merges.',
    scalingModel: 'Horizontal shards + ClickHouse Keeper replication; object-storage separation in Cloud.',
    whenToUse: [
      'Product analytics, observability logs/metrics, ad-tech, and real-time dashboards over billions of events.',
    ],
    gotchas: [
      'Terrible for frequent single-row updates/deletes (OLTP)—mutations rewrite entire data parts.',
      'Insert in large batches (1,000+ rows/sec or async_insert); tiny row-by-row inserts create "Too many parts" errors.',
      'ORDER BY in MergeTree defines the physical sparse primary index—choose filter columns carefully.',
    ],
    keyPrimitives: ['Columnar Storage', 'MergeTree Engine', 'Sparse Primary Index', 'Materialized Views', 'Batch Inserts'],
    cheatSheetTitle: 'MergeTree Analytics Table',
    cheatSheetLang: 'sql',
    cheatSheet: `CREATE TABLE page_views (
  tenant_id UInt32,
  ts DateTime,
  path LowCardinality(String),
  duration_ms UInt32
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(ts)
ORDER BY (tenant_id, path, ts);`,
    alternatives: [
      { idOrName: 'postgresql', contrast: 'Row-oriented OLTP DB; struggles on multi-billion row analytical scans.' },
      { idOrName: 'elasticsearch', contrast: 'Inverted index optimized for arbitrary full-text log search rather than fast SQL aggregations.' },
    ],
    flashcards: [
      {
        question: 'Why does ClickHouse fail with "Too many parts" if an app runs 500 single-row INSERTs per second?',
        answer: 'Each INSERT creates a new immutable MergeTree data part on disk. Tiny inserts overwhelm background merges. Always batch inserts or enable `async_insert=1`.',
        hint: 'Immutable parts per INSERT.',
      },
    ],
    quiz: {
      scenario: 'You need sub-second P95 latency for `SELECT count(), avg(latency) FROM events WHERE org_id = 5 GROUP BY endpoint` across 20 billion telemetry rows. Which database fits best?',
      options: [
        'SQLite in WAL mode',
        'ClickHouse with MergeTree ordered by (org_id, endpoint)',
        'MongoDB with a 16MB embedded array',
        'Redis Sorted Sets',
      ],
      correctIndex: 1,
      explanation: 'Columnar OLAP engines like ClickHouse only read the referenced columns (`org_id`, `endpoint`, `latency`) and run vectorized aggregations across billions of rows.',
    },
  },
  {
    id: 'elasticsearch',
    name: 'Elasticsearch / OpenSearch',
    category: 'databases',
    tagline: 'Distributed search & analytics engine built on Apache Lucene inverted indexes.',
    tier: 'Industry Standard',
    officialUrl: 'https://www.elastic.co/guide/index.html',
    tags: ['search', 'full-text', 'lucene', 'elk', 'observability'],
    mentalModel:
      'Tokenizes text into terms and builds an inverted index (term → list of document IDs) across sharded Lucene segments, enabling fuzzy matching, relevance scoring (BM25), facets, and log search.',
    architectureSummary: 'Distributed cluster of shards (each a Lucene instance) with primary/replica shards.',
    scalingModel: 'Horizontal node scaling + ILM (Index Lifecycle Management) rollover for time-series logs.',
    whenToUse: [
      'Complex full-text search with fuzzy typos, synonyms, highlighting, and multi-facet filtering.',
      'Centralized log exploration (ELK / OpenSearch Dashboards).',
    ],
    gotchas: [
      'Deep pagination (`from: 10000`) is expensive across shards; use `search_after` or Point-in-Time.',
      'Shard over-allocation (thousands of tiny shards) wastes JVM heap and destabilizes the cluster.',
      'Not a primary source of truth—keep canonical data in Postgres/S3 and sync via CDC/queues.',
    ],
    keyPrimitives: ['Inverted Index', 'Analyzers & Tokenizers', 'BM25 Scoring', 'Shards & Replicas', 'search_after'],
    cheatSheetTitle: 'Multi-Match Fuzzy Search Query',
    cheatSheetLang: 'json',
    cheatSheet: `POST /products/_search
{
  "query": {
    "multi_match": {
      "query": "wireles headphnes",
      "fields": ["title^3", "description"],
      "fuzziness": "AUTO"
    }
  },
  "size": 20
}`,
    alternatives: [
      { idOrName: 'algolia-meilisearch', contrast: 'Simpler, zero-JVM instant search engines for product catalogs.' },
      { idOrName: 'postgresql', contrast: 'Built-in tsvector full-text search is enough for simple search without running a cluster.' },
    ],
    flashcards: [
      {
        question: 'Why should you avoid deep `from/size` pagination in Elasticsearch and use `search_after` instead?',
        answer: 'To return `from: 10000, size: 20` across 5 shards, every shard must sort and return 10,020 docs to the coordinator. `search_after` uses cursor values from the last hit in O(size).',
        hint: 'Coordinator merge cost across shards.',
      },
    ],
    quiz: {
      scenario: 'Your product search results miss "iPhone 15" when users type "ipohne" and you need weighted field boosting (`title^3`) plus faceted category counts. What core data structure powers this?',
      options: [
        'B-Tree clustered primary key',
        'Lucene inverted index with analyzers and BM25 scoring',
        'Write-Ahead Log compaction',
        'LSM-tree bloom filter only',
      ],
      correctIndex: 1,
      explanation: 'Elasticsearch/OpenSearch uses Lucene inverted indexes with custom analyzers and BM25 scoring to support fuzzy matching, boosting, and fast aggregations.',
    },
  },
  {
    id: 'pinecone',
    name: 'Pinecone (Vector DB)',
    category: 'databases',
    tagline: 'Managed vector database for semantic search, RAG, and high-dimensional embeddings.',
    tier: 'Specialized',
    officialUrl: 'https://docs.pinecone.io/',
    tags: ['vector', 'rag', 'embeddings', 'ai', 'ann', 'hybrid-search'],
    mentalModel:
      'Indexes dense floating-point vectors (e.g. 1536-dim embeddings) using Approximate Nearest Neighbor (ANN) algorithms like HNSW alongside metadata filters for sub-50ms semantic retrieval.',
    architectureSummary: 'Serverless namespace-partitioned vector index separating storage (object store) and query compute.',
    scalingModel: 'Serverless automatic scaling per namespace; metadata filtering.',
    whenToUse: [
      'Retrieval-Augmented Generation (RAG), semantic search, deduplication, and recommendation engines at high vector scale (10M+ vectors).',
    ],
    gotchas: [
      'Embeddings from different models (e.g., Gemini vs OpenAI) are incompatible—changing embedding models requires re-indexing.',
      'For <1M vectors already stored in Postgres, `pgvector` avoids operating a separate database.',
      'Dense vectors alone miss exact SKUs/codes; combine with sparse/keyword search (hybrid search) + reranking.',
    ],
    keyPrimitives: ['Cosine / Dot-Product Similarity', 'ANN / HNSW', 'Namespaces', 'Metadata Filtering', 'Hybrid Search'],
    cheatSheetTitle: 'Upsert & Filtered Vector Query',
    cheatSheetLang: 'typescript',
    cheatSheet: `const index = pc.index('knowledge-base').namespace('docs');
await index.upsert([{
  id: 'doc-101',
  values: embeddingVector,
  metadata: { category: 'networking', year: 2026 }
}]);

const hits = await index.query({
  vector: queryEmbedding,
  topK: 5,
  filter: { category: { $eq: 'networking' } },
  includeMetadata: true,
});`,
    alternatives: [
      { idOrName: 'postgresql', contrast: 'pgvector keeps vectors transactional alongside relational data for small/medium scale.' },
      { idOrName: 'elasticsearch', contrast: 'Supports both BM25 keyword and kNN vector search in one cluster.' },
    ],
    flashcards: [
      {
        question: 'Why does pure dense vector search often struggle when users search for exact error codes like "ERR_ECONNREFUSED" or SKU numbers?',
        answer: 'Dense embeddings capture semantic meaning rather than exact lexical tokens. Hybrid search (combining BM25/sparse keyword scores with dense vector similarity) solves this.',
        hint: 'Semantic vs exact token matching.',
      },
    ],
    quiz: {
      scenario: 'Your RAG app already runs on PostgreSQL with 200,000 document chunks and needs transactional consistency when users delete a file. What should you evaluate before adopting a standalone vector DB?',
      options: [
        'Storing vectors in Redis Pub/Sub',
        'Using pgvector directly inside PostgreSQL to avoid dual-write sync bugs',
        'Saving embeddings in browser localStorage',
        'Switching to MySQL utf8mb3',
      ],
      correctIndex: 1,
      explanation: 'At 200K vectors, `pgvector` (with HNSW indexing) keeps embeddings transactional with source rows and eliminates dual-write synchronization overhead.',
    },
  },
];
