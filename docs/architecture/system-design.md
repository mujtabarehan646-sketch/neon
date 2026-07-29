# System Design

## High-Level Architecture Diagram

```
                                    ┌─────────────────┐
                                    │   Load Balancer │
                                    │   (nginx/ALB)   │
                                    └────────┬────────┘
                                             │
                                    ┌────────▼────────┐
                                    │   API Gateway   │
                                    │  (Rate Limit,   │
                                    │   Auth, Route)  │
                                    └────────┬────────┘
                                             │
              ┌──────────────────────────────┼──────────────────────────────┐
              │                              │                              │
     ┌────────▼────────┐           ┌────────▼────────┐           ┌────────▼────────┐
     │  Auth Service   │           │  Core Services  │           │  Worker Service │
     │                 │           │                 │           │                 │
     │ - JWT Issue     │           │ - Agents        │           │ - Async Jobs    │
     │ - Session Mgmt  │           │ - Organizations │           │ - Event Process │
     │ - RBAC          │           │ - Tasks         │           │ - Schedulers    │
     └────────┬────────┘           │ - Workflows     │           └────────┬────────┘
              │                    └────────┬────────┘                    │
              │                             │                             │
              └─────────────────────────────┼─────────────────────────────┘
                                            │
                                   ┌────────▼────────┐
                                   │   Message Bus   │
                                   │   (RabbitMQ)    │
                                   └────────┬────────┘
                                            │
              ┌─────────────────────────────┼─────────────────────────────┐
              │                             │                             │
     ┌────────▼────────┐           ┌────────▼────────┐           ┌────────▼────────┐
     │   PostgreSQL    │           │      Redis      │           │  Object Storage │
     │                 │           │                 │           │      (S3)       │
     │ - Primary DB    │           │ - Cache         │           │ - Files         │
     │ - Full-text     │           │ - Sessions      │           │ - Assets        │
     │ - JSONB         │           │ - Pub/Sub       │           │ - Backups       │
     └─────────────────┘           │ - Rate Limit    │           └─────────────────┘
                                   └─────────────────┘
```

## Component Details

### API Gateway

**Technology**: Fastify with custom middleware

**Responsibilities**:
- Request routing
- Authentication validation
- Rate limiting
- Request/response transformation
- CORS handling
- Request logging
- Circuit breaker for downstream services

```typescript
// Gateway middleware pipeline
request → cors → rateLimit → authenticate → validate → route → log → response
```

### Auth Service

**Responsibilities**:
- User authentication (email/password, OAuth, SSO)
- JWT token issuance and refresh
- Session management
- RBAC enforcement
- API key management
- MFA support

**Token Structure**:
```typescript
interface JWTPayload {
  sub: UserId;
  org: OrganizationId;
  roles: Role[];
  permissions: Permission[];
  iat: number;
  exp: number;
  jti: string; // Unique token ID for revocation
}
```

### Core Services

Each core service is a self-contained module following clean architecture:

```
services/
├── agents/
│   ├── domain/
│   ├── application/
│   ├── infrastructure/
│   └── interface/
├── organizations/
├── tasks/
├── workflows/
└── ...
```

### Worker Service

**Responsibilities**:
- Async job processing
- Event consumption and handling
- Scheduled tasks (cron)
- Background AI agent execution
- Webhook delivery
- Email sending

**Job Types**:
1. **Immediate**: Process ASAP
2. **Delayed**: Process after specified time
3. **Recurring**: Cron-based execution
4. **Batched**: Group multiple operations

## Data Flow Patterns

### Synchronous Request Flow

```
Client → API Gateway → Auth Check → Controller → Use Case → Repository → Database
                                                              ↓
Client ← Response ← Controller ← DTO ← Entity ← Repository ←──┘
```

### Asynchronous Event Flow

```
Domain Event → Event Bus → Queue → Worker → Event Handler → Side Effects
```

### CQRS Flow

```
Write Path:
Command → Command Handler → Aggregate → Repository → Database → Domain Event

Read Path:
Query → Query Handler → Read Model → Cache/DB → DTO → Response
```

## Database Architecture

### Connection Pooling

```typescript
interface PoolConfig {
  min: 5;           // Minimum connections
  max: 50;          // Maximum connections
  idleTimeout: 30s; // Close idle connections
  acquireTimeout: 5s; // Max wait for connection
}
```

### Read/Write Splitting

```
Writes → Primary (sync)
Reads  → Replicas (async, eventual consistency acceptable)
```

### Sharding Strategy

**Phase 1**: Single database with partitioning
**Phase 2**: Horizontal sharding by organization_id
**Phase 3**: Time-series data separation

## Caching Strategy

### Cache Layers

```
┌─────────────────────────────────────────────────────┐
│ L1: In-Memory Cache (node-local, 100ms TTL)        │
│ - Frequently accessed config                        │
│ - User session data                                 │
├─────────────────────────────────────────────────────┤
│ L2: Redis Distributed Cache (5min TTL)             │
│ - API responses                                     │
│ - Computed aggregations                             │
│ - Rate limit counters                               │
├─────────────────────────────────────────────────────┤
│ L3: CDN (1hr+ TTL)                                  │
│ - Static assets                                     │
│ - Public API documentation                          │
└─────────────────────────────────────────────────────┘
```

### Cache Invalidation

1. **Time-based**: TTL expiration
2. **Event-based**: Invalidate on write events
3. **Manual**: Admin-triggered cache clear
4. **Version-based**: Key versioning for schema changes

## Message Queue Architecture

### Exchange Types

1. **Direct**: Point-to-point messaging
2. **Fanout**: Broadcast to all consumers
3. **Topic**: Pattern-based routing
4. **Headers**: Complex routing rules

### Queue Configuration

```typescript
interface QueueConfig {
  durable: true;        // Survive broker restarts
  autoAck: false;       // Manual acknowledgment
  maxPriority: 10;      // Priority queue support
  deadLetter: 'dlx';    // Dead letter exchange
  messageTTL: '24h';    // Max message age
}
```

### Message Guarantees

- **At-least-once**: Messages may be delivered multiple times
- **Ordering**: FIFO within partition/shard
- **Durability**: Persisted to disk before acknowledgment

## Security Architecture

### Defense in Depth

```
┌─────────────────────────────────────────────────────┐
│ Layer 1: Network Security                           │
│ - VPC isolation                                     │
│ - Security groups                                   │
│ - DDoS protection                                   │
├─────────────────────────────────────────────────────┤
│ Layer 2: Application Security                       │
│ - Input validation                                  │
│ - SQL injection prevention                          │
│ - XSS prevention                                    │
│ - CSRF tokens                                       │
├─────────────────────────────────────────────────────┤
│ Layer 3: Authentication & Authorization             │
│ - JWT validation                                    │
│ - RBAC/ABAC                                         │
│ - API key verification                              │
├─────────────────────────────────────────────────────┤
│ Layer 4: Data Security                              │
│ - Encryption at rest                                │
│ - Encryption in transit                             │
│ - Field-level encryption                            │
└─────────────────────────────────────────────────────┘
```

### API Security Headers

```typescript
const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Content-Security-Policy': "default-src 'self'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
```

## Observability Stack

### Logging Pipeline

```
Application → Structured JSON Logs → Fluentd → Elasticsearch → Kibana
                                              ↓
                                        AlertManager
```

### Metrics Collection

```
Application → Prometheus Metrics → Prometheus Server → Grafana
                                          ↓
                                    AlertManager → Slack/PagerDuty
```

### Distributed Tracing

```
Application → OpenTelemetry SDK → Jaeger Collector → Jaeger Query
```

### Correlation IDs

Every request gets a unique correlation ID propagated through:
- HTTP headers (`X-Correlation-ID`)
- Log entries
- Span context
- Event metadata

## Failure Handling

### Circuit Breaker Pattern

```typescript
enum CircuitState {
  CLOSED = 'CLOSED',      // Normal operation
  OPEN = 'OPEN',          // Failing, reject requests
  HALF_OPEN = 'HALF_OPEN' // Testing recovery
}

interface CircuitBreakerConfig {
  failureThreshold: 5;     // Failures before opening
  resetTimeout: 30000;     // Time before half-open
  successThreshold: 3;     // Successes to close
}
```

### Retry Strategy

```typescript
interface RetryConfig {
  maxRetries: 3;
  baseDelay: 1000;
  maxDelay: 10000;
  backoff: 'exponential'; // exponential, linear, fixed
  retryableErrors: [     // Only retry specific errors
    'ECONNRESET',
    'ETIMEDOUT',
    'EAI_AGAIN'
  ];
}
```

### Graceful Degradation

When dependencies fail:
1. Return cached data if available
2. Return partial response with degraded functionality
3. Queue requests for later processing
4. Return user-friendly error messages

## Performance Optimization

### Database Optimization

1. **Indexing Strategy**:
   - B-tree for equality/range queries
   - GIN for JSONB columns
   - Partial indexes for filtered queries
   - Covering indexes for frequent queries

2. **Query Optimization**:
   - EXPLAIN ANALYZE for slow queries
   - Connection pooling
   - Prepared statements
   - Batch operations

3. **Partitioning**:
   - Range partitioning for time-series data
   - List partitioning for multi-tenant data

### Application Optimization

1. **Lazy Loading**: Load modules on demand
2. **Code Splitting**: Separate bundles per module
3. **Tree Shaking**: Remove unused code
4. **Compression**: gzip/brotli for responses

### Network Optimization

1. **HTTP/2**: Multiplexed connections
2. **Keep-Alive**: Reuse TCP connections
3. **CDN**: Edge caching for static content
4. **Compression**: Response compression

## Disaster Recovery

### Backup Strategy

```
┌─────────────────────────────────────────────────────┐
│ PostgreSQL WAL Archiving                            │
│ - Continuous backup to S3                           │
│ - Point-in-time recovery capability                 │
├─────────────────────────────────────────────────────┤
│ Daily Full Backups                                  │
│ - Retained for 30 days                              │
│ - Encrypted at rest                                 │
├─────────────────────────────────────────────────────┤
│ Cross-Region Replication                            │
│ - Async replica in different region                 │
│ - Failover capability                               │
└─────────────────────────────────────────────────────┘
```

### Recovery Time Objectives

| Metric | Target | Strategy |
|--------|--------|----------|
| RTO (Recovery Time Objective) | < 1 hour | Automated failover |
| RPO (Recovery Point Objective) | < 5 minutes | WAL archiving |

## Scaling Strategy

### Vertical Scaling (Short-term)

- Increase instance size
- Add more CPU/RAM
- Upgrade database instance

### Horizontal Scaling (Long-term)

```
Phase 1: Single instance (0-1K users)
Phase 2: Load balanced instances (1K-10K users)
Phase 3: Service decomposition (10K-100K users)
Phase 4: Microservices + sharding (100K+ users)
```

### Auto-scaling Triggers

- CPU > 70% for 5 minutes
- Memory > 80% for 5 minutes
- Request queue depth > 100
- Response time p99 > 500ms

## Cost Optimization

1. **Right-sizing**: Match resources to actual usage
2. **Spot Instances**: For stateless workers
3. **Reserved Capacity**: For predictable workloads
4. **Data Lifecycle**: Archive old data to cheaper storage
5. **Caching**: Reduce database load

## Compliance Considerations

- **GDPR**: Data residency, right to erasure
- **SOC 2**: Access controls, audit logging
- **HIPAA**: If handling health data (future)
- **PCI DSS**: If handling payments (isolated service)
