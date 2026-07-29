# System Architecture Document
## Hermes AI Operating System

**Version:** 1.0.0  
**Status:** Foundation Phase  
**Last Updated:** 2024  
**Owner:** Engineering Team  

---

## 1. Architecture Overview

### 1.1 Architectural Style
Hermes employs a **Hybrid Microservices Architecture** combining:
- **Clean Architecture** for internal service structure
- **Event-Driven Architecture** for inter-service communication
- **Domain-Driven Design** for bounded contexts
- **Hexagonal Architecture** (Ports & Adapters) for testability

### 1.2 Design Principles
1. **Single Responsibility**: Each service has one clear purpose
2. **Loose Coupling**: Services communicate via events, not direct calls
3. **High Cohesion**: Related functionality stays together
4. **Failure Isolation**: One service failure doesn't cascade
5. **Independent Deployability**: Services deploy without coordination
6. **Data Ownership**: Each service owns its data schema

---

## 2. System Context

```
┌─────────────────────────────────────────────────────────────────┐
│                         External Systems                         │
├─────────────┬─────────────┬─────────────┬───────────────────────┤
│   Users     │   Agents    │  Third-party│   Monitoring Tools    │
│  (Web/Mobile)│  (AI/ML)    │   APIs      │ (Prometheus,Grafana) │
└──────┬──────┴──────┬──────┴──────┬──────┴───────────┬───────────┘
       │             │             │                   │
       ▼             ▼             ▼                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API Gateway (Kong/Traefik)                  │
│         ─────────────────────────────────────────────            │
│         Auth │ Rate Limit │ Routing │ Load Balancing            │
└─────────────────────────────────────────────────────────────────┘
                                │
       ┌────────────────────────┼────────────────────────┐
       ▼                        ▼                        ▼
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│   Identity  │          │    Core     │          │   Agent     │
│   Service   │          │   Service   │          │  Service    │
└──────┬──────┘          └──────┬──────┘          └──────┬──────┘
       │                        │                        │
       └────────────────────────┼────────────────────────┘
                                │
                    ┌───────────▼───────────┐
                    │    Event Bus          │
                    │   (NATS/RabbitMQ)     │
                    └───────────┬───────────┘
                                │
       ┌────────────────────────┼────────────────────────┐
       ▼                        ▼                        ▼
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│  Workflow   │          │   Messaging │          │  Analytics  │
│  Service    │          │   Service   │          │   Service   │
└──────┬──────┘          └──────┬──────┘          └──────┬──────┘
       │                        │                        │
       └────────────────────────┼────────────────────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Data Layer          │
                    │ ───────────────────── │
                    │ PostgreSQL │ Redis    │
                    │    S3      │ Kafka    │
                    └───────────────────────┘
```

---

## 3. Core Services

### 3.1 API Gateway
**Technology:** Kong Gateway (Enterprise) or Traefik  
**Responsibilities:**
- Request routing and load balancing
- Authentication delegation
- Rate limiting and throttling
- Request/response transformation
- SSL termination
- Circuit breaking

**Configuration Strategy:**
- Declarative configuration via GitOps
- Dynamic plugin loading
- Hot-reload capability

### 3.2 Identity Service
**Bounded Context:** Authentication & Authorization  
**Responsibilities:**
- User registration and authentication
- MFA management
- Session management
- API key lifecycle
- RBAC enforcement
- SSO integration (SAML/OIDC)

**Key Components:**
```
identity-service/
├── domain/
│   ├── entities/
│   │   ├── User.ts
│   │   ├── Organization.ts
│   │   ├── Workspace.ts
│   │   └── Role.ts
│   ├── value-objects/
│   │   ├── Email.ts
│   │   ├── PasswordHash.ts
│   │   └── Permission.ts
│   └── repositories/
│       └── UserRepository.ts (interface)
├── application/
│   ├── use-cases/
│   │   ├── AuthenticateUser.ts
│   │   ├── CreateUser.ts
│   │   ├── AssignRole.ts
│   │   └── GenerateApiKey.ts
│   ├── services/
│   │   ├── TokenService.ts
│   │   └── PasswordService.ts
│   └── dtos/
├── infrastructure/
│   ├── persistence/
│   │   └── PostgreSQLUserRepository.ts
│   ├── messaging/
│   │   └── EventPublisher.ts
│   └── external/
│       ├── SMTPProvider.ts
│       └── SSOProvider.ts
└── interface/
    ├── http/
    │   └── AuthController.ts
    └── grpc/
        └── IdentityServiceGrpc.ts
```

### 3.3 Core Service
**Bounded Context:** Organization & Workspace Management  
**Responsibilities:**
- Organization lifecycle
- Workspace provisioning
- Member management
- Billing integration
- Resource quota enforcement
- Audit logging

### 3.4 Agent Service
**Bounded Context:** AI Agent Registry & Management  
**Responsibilities:**
- Agent registration and discovery
- Capability definition
- Configuration management
- Health monitoring
- Version control
- Scaling orchestration

### 3.5 Workflow Service
**Bounded Context:** Process Orchestration  
**Responsibilities:**
- Workflow definition and versioning
- State machine execution
- Agent coordination
- Compensation handling
- Timeout management
- Retry policies

### 3.6 Messaging Service
**Bounded Context:** Event Communication  
**Responsibilities:**
- Event publishing
- Subscription management
- Message routing
- Dead letter handling
- Event replay
- Schema validation

### 3.7 Analytics Service
**Bounded Context:** Observability & Insights  
**Responsibilities:**
- Metrics aggregation
- Log processing
- Trace correlation
- Dashboard generation
- Alert evaluation
- Usage analytics

---

## 4. Communication Patterns

### 4.1 Synchronous Communication
**Use Cases:**
- User-facing API requests
- Real-time queries requiring immediate response
- Health checks

**Protocol:** REST over HTTP/2 with gRPC for internal service-to-service

**Pattern:**
```
Client → API Gateway → Service A → Service B (gRPC) → Response
```

### 4.2 Asynchronous Communication
**Use Cases:**
- Event propagation
- Background processing
- Inter-service notifications
- Audit logging

**Protocol:** NATS JetStream or RabbitMQ

**Pattern:**
```
Service A → Publish Event → Event Bus → Subscribers
                                      → Service B
                                      → Service C
                                      → Audit Log
```

### 4.3 Event Schema
All events follow CloudEvents specification v1.0:

```json
{
  "specversion": "1.0",
  "id": "uuid-v4",
  "source": "service-name",
  "type": "domain.event.name",
  "datacontenttype": "application/json",
  "time": "ISO-8601-timestamp",
  "subject": "resource-id",
  "data": { ... }
}
```

---

## 5. Data Architecture

### 5.1 Database Per Service
Each service owns its database schema:
- No cross-service database access
- Data shared only via APIs or events
- Independent schema evolution

### 5.2 PostgreSQL Strategy
**Primary Database:** PostgreSQL 16+  
**Features Used:**
- Row-Level Security (RLS) for multi-tenancy
- Logical replication for read replicas
- Partitioning for time-series data
- Full-text search where applicable
- JSONB for flexible schemas

### 5.3 Caching Strategy
**L1 Cache:** In-memory (Node.js process)  
**L2 Cache:** Redis Cluster  
**CDN:** CloudFlare or AWS CloudFront

**Cache Keys Pattern:**
```
hermes:{tenant}:{service}:{entity}:{id}:{version}
```

### 5.4 Data Flow
```
Write Path:
API → Service → Validate → Begin Transaction
           → Write to DB → Publish Domain Event
           → Commit Transaction → Return Response

Read Path:
API → Service → Check Cache → Cache Hit? Return
           → Cache Miss → Query DB → Update Cache → Return
```

---

## 6. Security Architecture

### 6.1 Defense in Depth
```
┌─────────────────────────────────────────────────────────┐
│                    Network Layer                         │
│  VPC │ Subnets │ Security Groups │ WAF │ DDoS Protection│
└─────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────┐
│                    Application Layer                     │
│  API Gateway Auth │ Rate Limiting │ Input Validation    │
└─────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────┐
│                    Service Layer                         │
│  JWT Validation │ RBAC │ Tenant Isolation │ Audit Logs  │
└─────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────┐
│                    Data Layer                            │
│  RLS │ Encryption │ Parameterized Queries │ Secrets Mgmt│
└─────────────────────────────────────────────────────────┘
```

### 6.2 Authentication Flow
1. Client authenticates via Identity Service
2. JWT issued with tenant, roles, permissions
3. API Gateway validates JWT signature
4. Services extract tenant context from JWT
5. RBAC enforced at service level
6. All actions logged to audit trail

### 6.3 Multi-Tenancy Implementation
**Strategy:** Discriminator Column + Row-Level Security

```sql
-- Enable RLS on all tenant tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their tenant's data
CREATE POLICY tenant_isolation ON users
  USING (tenant_id = current_setting('app.current_tenant')::uuid);
```

---

## 7. Observability Architecture

### 7.1 Three Pillars Implementation

#### Logging
- **Format:** Structured JSON logs
- **Correlation:** Trace ID propagated across services
- **Aggregation:** FluentBit → Elasticsearch/Loki
- **Retention:** 30 days hot, 90 days cold

#### Metrics
- **Standard:** Prometheus metrics from all services
- **Custom:** Business metrics (agents created, workflows executed)
- **Aggregation:** Prometheus → Thanos/Cortex
- **Visualization:** Grafana dashboards

#### Tracing
- **Standard:** OpenTelemetry SDK in all services
- **Propagation:** W3C Trace Context headers
- **Collection:** OTel Collector → Jaeger/Tempo
- **Sampling:** Adaptive sampling based on error rate

### 7.2 Correlation ID Flow
```
Request → [X-Correlation-ID: uuid] → All Services
                                    → All Logs
                                    → All Spans
                                    → All Events
```

---

## 8. Deployment Architecture

### 8.1 Kubernetes Topology
```
┌─────────────────────────────────────────────────────────┐
│                    Kubernetes Cluster                    │
│  ─────────────────────────────────────────────────────  │
│  Namespace: hermes-prod                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │
│  │   Identity  │  │    Core     │  │   Agent     │      │
│  │  Deployment │  │  Deployment │  │  Deployment │      │
│  │   (3 pods)  │  │   (3 pods)  │  │   (3 pods)  │      │
│  └─────────────┘  └─────────────┘  └─────────────┘      │
│                                                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │
│  │  Workflow   │  │  Messaging  │  │  Analytics  │      │
│  │  Deployment │  │  Deployment │  │  Deployment │      │
│  │   (3 pods)  │  │   (3 pods)  │  │   (2 pods)  │      │
│  └─────────────┘  └─────────────┘  └─────────────┘      │
│                                                          │
│  StatefulSets:                                           │
│  - PostgreSQL (Patroni HA)                               │
│  - Redis Cluster                                         │
│  - NATS Cluster                                          │
└─────────────────────────────────────────────────────────┘
```

### 8.2 CI/CD Pipeline
```
Code Commit → Lint → Test → Build → Scan → Push → Deploy
     │          │       │       │       │       │
     │          │       │       │       │       └→ ArgoCD
     │          │       │       │       │
     │          │       │       │       └→ ECR/GAR
     │          │       │       │
     │          │       │       └→ Trivy/Snyk
     │          │       │
     │          │       └→ Docker Build
     │          │
     │          └→ Jest + Integration Tests
     │
     └→ ESLint + Prettier + Type Check
```

### 8.3 Deployment Strategies
- **Blue-Green:** For major version releases
- **Canary:** For minor updates (10% → 50% → 100%)
- **Rolling:** For patch updates

---

## 9. Scalability Strategy

### 9.1 Horizontal Scaling Triggers
| Metric | Threshold | Action |
|--------|-----------|--------|
| CPU | > 70% avg 5min | Scale up pods |
| Memory | > 80% avg 5min | Scale up pods |
| Request Queue | > 100 pending | Scale up pods |
| Database Connections | > 80% pool | Add read replicas |
| Event Lag | > 1000 messages | Scale consumers |

### 9.2 Database Scaling
1. **Read Replicas:** For read-heavy workloads
2. **Connection Pooling:** PgBouncer at service layer
3. **Partitioning:** Time-based for event tables
4. **Sharding:** Tenant-based for horizontal scale

### 9.3 Caching Layers
```
Request → CDN → API Gateway Cache → Service Cache (L1)
                                     → Redis (L2)
                                     → Database
```

---

## 10. Failure Handling

### 10.1 Resilience Patterns
- **Circuit Breaker:** Prevent cascade failures
- **Retry with Backoff:** Exponential backoff for transient errors
- **Bulkhead:** Isolate resources per tenant
- **Timeout:** All external calls have timeouts
- **Fallback:** Graceful degradation when dependencies fail

### 10.2 Error Classification
| Type | Handling | Example |
|------|----------|---------|
| Transient | Retry | Network timeout |
| Permanent | Fail Fast | Invalid input |
| Expected | Handle | Rate limit exceeded |
| Unexpected | Alert | Null pointer |

### 10.3 Disaster Recovery
- **RPO:** < 1 minute (WAL archiving)
- **RTO:** < 5 minutes (automated failover)
- **Backup Strategy:** Continuous WAL + daily full backup
- **Multi-Region:** Active-passive for critical services

---

## 11. Technology Stack Summary

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Runtime | Node.js 20 LTS | Performance, ecosystem, team familiarity |
| Language | TypeScript 5.x | Type safety, developer experience |
| Framework | NestJS | Clean architecture support, modularity |
| Database | PostgreSQL 16 | ACID compliance, advanced features |
| Cache | Redis 7 | Performance, data structures |
| Message Queue | NATS JetStream | Simplicity, performance, cloud-native |
| API Gateway | Kong | Plugin ecosystem, performance |
| Container | Docker | Standardization, portability |
| Orchestration | Kubernetes | Industry standard, scalability |
| IaC | Terraform | Multi-cloud support, state management |
| CI/CD | GitHub Actions + ArgoCD | GitOps, automation |
| Monitoring | Prometheus + Grafana | Industry standard, flexibility |
| Tracing | OpenTelemetry + Tempo | Vendor-neutral, powerful |
| Logging | Loki + FluentBit | Cost-effective, integrated |

---

## 12. Module Integration Guide

### 12.1 Adding a New Service
1. Create service following Clean Architecture template
2. Define domain entities and value objects
3. Implement repository interfaces
4. Create use cases for business logic
5. Add HTTP/gRPC adapters
6. Register with API Gateway
7. Add observability instrumentation
8. Write integration tests
9. Document API contracts

### 12.2 Event Contract
New events must:
1. Follow CloudEvents specification
2. Be registered in schema registry
3. Include versioning in event type
4. Have backward-compatible schema changes
5. Include correlation metadata

### 12.3 API Contract
New endpoints must:
1. Follow REST conventions
2. Include OpenAPI documentation
3. Support pagination for collections
4. Use standard HTTP status codes
5. Include rate limiting headers

---

## 13. Appendix

### 13.1 Service Dependency Graph
```
Identity ← No dependencies
Core → Identity (for auth context)
Agent → Core (for workspace context)
Workflow → Agent, Core, Messaging
Messaging → No dependencies (infrastructure)
Analytics → All services (read-only event consumer)
```

### 13.2 Port Assignments
| Service | HTTP Port | gRPC Port | Metrics Port |
|---------|-----------|-----------|--------------|
| Identity | 3001 | 5001 | 9001 |
| Core | 3002 | 5002 | 9002 |
| Agent | 3003 | 5003 | 9003 |
| Workflow | 3004 | 5004 | 9004 |
| Messaging | 3005 | 5005 | 9005 |
| Analytics | 3006 | 5006 | 9006 |

### 13.3 Related Documents
- [PRD](./PRD.md)
- [Database Design](./DATABASE_DESIGN.md)
- [Engineering Standards](./ENGINEERING_STANDARDS.md)

---

*This document evolves with the system architecture. All changes must be reviewed by the architecture review board.*
