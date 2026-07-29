# Architecture Overview

## System Architecture

Hermes AI OS follows **Clean Architecture** with **Hexagonal Design Patterns** (Ports & Adapters), inspired by architectures at Stripe, Vercel, and Supabase.

### Architectural Principles

1. **Dependency Rule**: Dependencies point inward. Outer layers depend on inner layers, never vice versa.
2. **Separation of Concerns**: Each layer has a single responsibility.
3. **Testability**: Business logic is isolated from external concerns.
4. **Framework Independence**: Core business logic doesn't depend on frameworks.
5. **Database Independence**: Domain layer doesn't know about database implementation.

### Layer Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Interface Layer                          │
│  (Controllers, Routes, GraphQL, Webhooks, CLI)              │
├─────────────────────────────────────────────────────────────┤
│                   Application Layer                          │
│        (Use Cases, Services, DTOs, Command/Query)           │
├─────────────────────────────────────────────────────────────┤
│                      Domain Layer                            │
│     (Entities, Value Objects, Repository Interfaces)        │
└─────────────────────────────────────────────────────────────┘
                         ↓ depends on
┌─────────────────────────────────────────────────────────────┐
│                 Infrastructure Layer                         │
│    (Database, Email, Payments, External APIs, Cache)        │
└─────────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

#### Domain Layer (Enterprise Business Rules)
- **Entities**: Core business objects with identity (User, Organization, Agent, Task)
- **Value Objects**: Immutable objects defined by attributes (Email, Money, Timestamp)
- **Repository Interfaces**: Contracts for data persistence
- **Domain Events**: Events that represent significant business occurrences
- **Domain Services**: Business logic that doesn't fit in entities

#### Application Layer (Application Business Rules)
- **Use Cases**: Specific application actions (CreateAgent, AssignTask)
- **Application Services**: Orchestrate use cases and domain objects
- **DTOs**: Data Transfer Objects for input/output
- **Command/Query Handlers**: CQRS pattern implementation
- **Event Handlers**: Process domain events

#### Interface Layer (Adapters)
- **REST Controllers**: HTTP API endpoints
- **GraphQL Resolvers**: GraphQL API (future)
- **Webhook Handlers**: Incoming webhook processing
- **CLI Commands**: Command-line interface
- **Request/Response Mappers**: Transform between DTOs and HTTP

#### Infrastructure Layer (External Concerns)
- **Database Repositories**: Implementation of repository interfaces
- **External Services**: Email, payments, AI providers
- **Message Queue**: Event bus implementation
- **Cache**: Redis caching strategies
- **File Storage**: S3-compatible storage

## Design Patterns

### 1. Repository Pattern
Abstracts data access behind interfaces defined in the domain layer.

```typescript
// Domain defines the contract
interface IUserRepository {
  findById(id: UserId): Promise<User | null>;
  save(user: User): Promise<void>;
}

// Infrastructure implements it
class PostgresUserRepository implements IUserRepository {
  // PostgreSQL implementation
}
```

**Why**: Enables database independence, testability with mocks, and clean separation.

### 2. Unit of Work Pattern
Ensures atomic operations across multiple repositories.

```typescript
interface IUnitOfWork {
  startTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}
```

**Why**: Maintains consistency across aggregate boundaries.

### 3. Domain Events
Decouple side effects from business logic.

```typescript
class AgentCreatedEvent extends DomainEvent {
  constructor(
    public readonly agentId: AgentId,
    public readonly organizationId: OrganizationId,
    public readonly timestamp: Date
  ) {}
}
```

**Why**: Enables eventual consistency, audit logging, and reactive systems.

### 4. CQRS (Command Query Responsibility Segregation)
Separate read and write models for scalability.

```typescript
// Commands (write)
class CreateAgentCommand {
  constructor(
    public readonly name: string,
    public readonly role: AgentRole,
    public readonly organizationId: OrganizationId
  ) {}
}

// Queries (read)
class GetAgentQuery {
  constructor(public readonly agentId: AgentId) {}
}
```

**Why**: Optimizes reads and writes independently, enables event sourcing.

### 5. Factory Pattern
Complex object creation logic.

```typescript
interface IAgentFactory {
  create(config: AgentConfig): Agent;
  createWithPermissions(config: AgentConfig, permissions: Permission[]): Agent;
}
```

**Why**: Encapsulates complex creation logic, ensures valid state.

## Module Architecture

Each module follows the same clean architecture structure:

```
modules/
├── agents/
│   ├── domain/
│   │   ├── entities/
│   │   ├── value-objects/
│   │   ├── events/
│   │   └── repositories/
│   ├── application/
│   │   ├── commands/
│   │   ├── queries/
│   │   ├── services/
│   │   └── dtos/
│   ├── infrastructure/
│   │   ├── repositories/
│   │   └── external-services/
│   └── interface/
│       ├── controllers/
│       └── routes/
├── organizations/
├── tasks/
├── workflows/
└── ...
```

**Why**: Consistent structure across modules enables discoverability and maintainability.

## Event-Driven Architecture

### Event Bus
Central event distribution system using publish-subscribe pattern.

```
┌──────────────┐      ┌─────────────┐      ┌──────────────┐
│   Producer   │ ────▶│  Event Bus  │─────▶│   Consumer   │
│  (Domain)    │      │  (RabbitMQ) │      │ (Handler)    │
└──────────────┘      └─────────────┘      └──────────────┘
```

### Event Categories
1. **Domain Events**: Business-level events (AgentCreated, TaskCompleted)
2. **Integration Events**: Cross-module events (OrganizationUpdated)
3. **System Events**: Infrastructure events (UserLoggedIn, RateLimitExceeded)

**Why**: Enables loose coupling, scalability, and real-time processing.

## Security Architecture

### Zero Trust Model
- Never trust, always verify
- Least privilege access
- Micro-segmentation

### Authentication Flow
```
Client → API Gateway → Auth Service → JWT Validation → Request Context
```

### Authorization
- RBAC (Role-Based Access Control)
- ABAC (Attribute-Based Access Control) for fine-grained permissions
- Policy-based authorization engine

### Data Protection
- Encryption at rest (AES-256)
- Encryption in transit (TLS 1.3)
- Field-level encryption for sensitive data

## Scalability Strategy

### Horizontal Scaling
- Stateless application servers
- Database read replicas
- Sharding strategy for high-volume tables

### Caching Strategy
- L1: In-memory cache (node-local)
- L2: Redis distributed cache
- L3: CDN for static assets

### Rate Limiting
- Token bucket algorithm
- Per-user, per-IP, per-endpoint limits
- Distributed rate limiting via Redis

## Observability

### Three Pillars
1. **Logging**: Structured JSON logs with correlation IDs
2. **Metrics**: Prometheus metrics with Grafana dashboards
3. **Tracing**: OpenTelemetry distributed tracing

### Health Checks
- Liveness probes
- Readiness probes
- Dependency health checks

## Technology Decisions

| Concern | Technology | Rationale |
|---------|-----------|-----------|
| Runtime | Node.js + TypeScript | Type safety, ecosystem, performance |
| Framework | Express + Fastify | Performance, middleware ecosystem |
| Database | PostgreSQL | ACID compliance, JSONB, extensions |
| Cache | Redis | Performance, pub/sub, data structures |
| Message Queue | RabbitMQ | Reliability, routing, delayed messages |
| ORM | Custom Repository Pattern | Full control, no abstraction leaks |
| Validation | Zod | Type-safe runtime validation |
| Testing | Jest + Testcontainers | Isolation, speed, Docker integration |
| Container | Docker + Kubernetes | Portability, orchestration |
| CI/CD | GitHub Actions | Integration, ecosystem |

## Trade-offs

### Custom Repository vs ORM
**Decision**: Custom repositories with SQL query builder

**Pros**:
- Full control over queries
- No abstraction leaks
- Better performance optimization
- Explicit is better than implicit

**Cons**:
- More boilerplate
- Manual migration management

**Why**: Enterprise systems need predictable performance and explicit behavior.

### Monorepo vs Polyrepo
**Decision**: Monorepo with module isolation

**Pros**:
- Shared tooling and configurations
- Easy cross-module refactoring
- Single version management
- Atomic commits across modules

**Cons**:
- Larger codebase
- Longer CI times (mitigated with affected builds)

**Why**: Modules need to evolve together initially; can extract later.

### REST vs GraphQL
**Decision**: REST first, GraphQL planned

**Pros (REST)**:
- Simpler initial implementation
- Better caching
- Easier debugging
- Universal support

**Why**: Start simple, add GraphQL when client needs demand it.

## Next Steps

1. Implement core domain entities
2. Set up database schema
3. Build authentication system
4. Implement event bus
5. Create module templates

## References

- [Clean Architecture by Robert C. Martin](https://blog.cleancoder.com/)
- [Domain-Driven Design by Eric Evans](https://domainlanguage.com/)
- [Building Event-Driven Microservices](https://www.oreilly.com/library/view/building-event-driven-microservices/9781492057888/)
- [Stripe Architecture](https://stripe.com/blog/architecture)
- [Vercel Engineering Blog](https://vercel.com/engineering)
