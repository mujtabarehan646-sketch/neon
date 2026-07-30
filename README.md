# 🚀 Hermes AI Operating System

> **Enterprise-grade AI Operating System for autonomous AI companies**  
> Built with production-quality architecture following best practices from Stripe, Vercel, Linear, and Google

---

## 🎯 Mission

Build a modular platform where **AI agents work together as different departments of a company**. Every module is independent but connected through APIs and events.

---

## 💡 Real-World Use Cases

### 1. Autonomous Customer Support Company
```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│ Support Agent   │────▶│ Escalation       │────▶│ Quality         │
│ AI              │     │ Manager AI       │     │ Assurance AI    │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                                │
                                ▼
                        ┌──────────────────┐
                        │ Analytics AI     │
                        │ (Insights & Reports)│
                        └──────────────────┘
```

**What it does:**
- Support Agent AI handles 80% of customer tickets automatically
- Escalation Manager AI routes complex issues to human agents
- Quality Assurance AI monitors all conversations for compliance
- Analytics AI generates daily reports on customer sentiment

### 2. AI-Powered Marketing Agency
- **Content Creator AI** - Writes blog posts, social media content, ad copy
- **SEO Specialist AI** - Optimizes content for search engines
- **Social Media Manager AI** - Schedules and publishes posts across platforms
- **Analytics AI** - Tracks engagement, ROI, and campaign performance

### 3. Software Development Team
- **Code Reviewer AI** - Reviews pull requests for bugs and best practices
- **Tester AI** - Writes unit tests, integration tests, E2E tests
- **DevOps AI** - Manages CI/CD pipelines, deployments, monitoring
- **Documentation AI** - Maintains up-to-date technical documentation

### 4. E-commerce Operations
- **Inventory Manager AI** - Tracks stock levels, predicts demand
- **Pricing Optimizer AI** - Adjusts prices based on competition and demand
- **Customer Service AI** - Handles inquiries, returns, refunds
- **Fraud Detection AI** - Prevents payment fraud and abuse

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    API Gateway (Port 3000)               │
│                   Rate Limiting + Routing                │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
┌──────────────┐ ┌──────────┐ ┌──────────┐
│  Identity    │ │   AI     │ │  Event   │
│  Service     │ │ Agents   │ │  Bus     │
│  (Port 3001) │ │ Service  │ │(RabbitMQ)│
└──────┬───────┘ └────┬─────┘ └────┬─────┘
       │              │             │
       └──────────────┼─────────────┘
                      │
        ┌─────────────┼─────────────┐
        │             │             │
        ▼             ▼             ▼
   ┌────────┐   ┌────────┐   ┌────────┐
   │Postgres│   │ Redis  │   │Logging │
   │  DB    │   │ Cache  │   │System  │
   └────────┘   └────────┘   └────────┘
```

### Key Architectural Decisions

| Decision | Why | Trade-offs |
|----------|-----|------------|
| **Clean Architecture** | Separation of concerns, testability | More boilerplate code |
| **Domain-Driven Design** | Aligns code with business domain | Learning curve for team |
| **Event-Driven** | Loose coupling, scalability | Eventual consistency |
| **Row-Level Security** | Multi-tenancy at database level | PostgreSQL-specific |
| **Argon2id** | GPU-resistant password hashing | Slower than bcrypt |

---

## ✅ How to Verify Everything Works

### Step 1: Start the Infrastructure

```bash
# Copy environment variables
cp .env.example .env

# Start all services (PostgreSQL, Redis, RabbitMQ, Identity Service, API Gateway)
docker-compose up -d

# Check if all containers are running
docker-compose ps
```

**Expected Output:**
```
NAME                    STATUS                   PORTS
hermes-postgres         Up (healthy)             5432/tcp
hermes-redis            Up (healthy)             6379/tcp
hermes-rabbitmq         Up (healthy)             5672/tcp, 15672/tcp
hermes-identity-service Up                       3001/tcp
hermes-api-gateway      Up                       3000/tcp
```

### Step 2: Verify Database Migration

```bash
# Check if users table was created
docker exec hermes-postgres psql -U hermes -d hermes_ai_os -c "\dt"
```

**Expected Output:**
```
          List of relations
 Schema | Name  | Type  | Owner  
--------+-------+-------+--------
 public | users | table | hermes
```

### Step 3: Test Authentication API

#### Register a New User

```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@hermes.ai",
    "password": "SecurePassword123!",
    "tenantId": "00000000-0000-0000-0000-000000000001",
    "role": "member"
  }'
```

**Expected Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "test@hermes.ai",
      "role": "member",
      "tenantId": "00000000-0000-0000-0000-000000000001"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Login

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@hermes.ai",
    "password": "SecurePassword123!"
  }'
```

#### Access Protected Route

```bash
# Replace TOKEN with the accessToken from login response
curl -X GET http://localhost:3001/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN_HERE"
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "test@hermes.ai",
    "role": "member",
    "tenantId": "00000000-0000-0000-0000-000000000001"
  }
}
```

### Step 4: Verify Multi-Tenancy & RBAC

#### Test Tenant Isolation

Users from Tenant A cannot access data from Tenant B (enforced by PostgreSQL Row-Level Security).

#### Test Role-Based Access Control

```bash
# Try admin-only action as a member (should fail with 403 Forbidden)
curl -X DELETE http://localhost:3001/users/some-user-id \
  -H "Authorization: Bearer MEMBER_TOKEN"
```

**Expected Response (403 Forbidden):**
```json
{
  "statusCode": 403,
  "error": "Forbidden",
  "message": "Insufficient permissions. Required: admin"
}
```

### Step 5: Monitor Services

| Service | Access | Credentials |
|---------|--------|-------------|
| **PostgreSQL** | `docker exec hermes-postgres psql -U hermes -d hermes_ai_os` | - |
| **Redis** | `docker exec hermes-redis redis-cli -a hermes_redis_password ping` | Password: `hermes_redis_password` |
| **RabbitMQ UI** | http://localhost:15672 | Username: `hermes`, Password: `hermes_rabbitmq_password` |

---

## 🔐 Security Features

| Feature | Implementation | Industry Standard |
|---------|---------------|-------------------|
| Password Hashing | Argon2id (64MB memory, 3 iterations) | OWASP Recommended |
| Token Authentication | JWT with 15min expiry + refresh tokens | OAuth 2.0 |
| Role-Based Access Control | 4-tier hierarchy (super_admin, admin, member, viewer) | RBAC Model |
| Multi-Tenancy | Row-Level Security in PostgreSQL | Zero-Trust |
| SQL Injection Prevention | Parameterized queries | OWASP Top 10 |
| Rate Limiting | 100 requests per 15 minutes | DDoS Protection |

---

## 📁 Project Structure

```
/workspace
├── src/
│   ├── identity/           # Identity & Access Management Service
│   │   ├── domain/         # Business rules, entities, value objects
│   │   │   ├── entities/
│   │   │   ├── value-objects/
│   │   │   ├── ports/      # Repository interfaces
│   │   │   └── events/
│   │   ├── application/    # Use cases, commands, DTOs
│   │   │   ├── commands/
│   │   │   ├── services/
│   │   │   └── dto/
│   │   ├── infrastructure/ # External implementations
│   │   │   ├── database/
│   │   │   └── auth/
│   │   └── interface/      # HTTP controllers, routes
│   │       └── http/
│   ├── shared/             # Shared kernel (events, base classes)
│   │   └── event-bus/
│   └── api-gateway/        # API Gateway configuration
├── docker/                 # Docker configurations
├── tests/                  # Integration & E2E tests
├── scripts/                # Utility scripts
├── docs/                   # Documentation
├── docker-compose.yml      # Container orchestration
├── .env.example            # Environment variables template
├── PRD.md                  # Product Requirements Document
├── SYSTEM_ARCHITECTURE.md  # System Architecture Document
├── DATABASE_DESIGN.md      # Database Design Document
└── ENGINEERING_STANDARDS.md # Engineering Standards
```

---

## 🧪 Running Tests

```bash
# Install dependencies
npm install

# Run unit tests
npm run test

# Run integration tests (requires Docker)
npm run test:integration

# Generate coverage report
npm run test:coverage
```

---

## 🚦 Current Status

| Component | Status | Description |
|-----------|--------|-------------|
| **Architecture Design** | ✅ Complete | Clean Architecture + DDD |
| **Documentation** | ✅ Complete | PRD, Architecture, DB Design, Standards |
| **Identity Service** | ✅ Complete | Auth, RBAC, Multi-tenancy |
| **Database Schema** | ✅ Complete | PostgreSQL with RLS |
| **Event Bus** | ✅ Complete | In-memory + RabbitMQ |
| **API Gateway** | ✅ Complete | Fastify routing |
| **Docker Setup** | ✅ Complete | All services containerized |
| **Integration Tests** | 🔄 Pending | Need implementation |
| **AI Agent Module** | ⏳ TODO | Next phase |
| **Workflow Engine** | ⏳ TODO | Future phase |
| **Kubernetes** | ⏳ TODO | Production deployment |

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [PRD.md](./PRD.md) | Product Requirements Document |
| [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) | System Architecture & Design |
| [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) | Database Schema & Design |
| [ENGINEERING_STANDARDS.md](./ENGINEERING_STANDARDS.md) | Coding Standards & Best Practices |

---

## 🆘 Troubleshooting

### Common Issues

**Issue: Containers won't start**
```bash
# Check disk space
df -h

# Clean up old containers
docker-compose down -v
docker system prune -a
```

**Issue: Database connection fails**
```bash
# Verify PostgreSQL is healthy
docker-compose ps postgres

# Check logs
docker-compose logs postgres
```

**Issue: Authentication returns 401**
- Ensure `JWT_SECRET` in `.env` matches across services
- Verify token hasn't expired (15 minutes for access tokens)
- Check that the Authorization header format is `Bearer <token>`

---

## 🚀 Next Steps

1. **Implement AI Agent Module** - Create autonomous agent framework
2. **Build Event-Driven Communication** - Connect services via RabbitMQ
3. **Add Workflow Engine** - Orchestrate multi-agent workflows
4. **Write Integration Tests** - End-to-end testing suite
5. **Deploy to Production** - Kubernetes manifests, CI/CD pipeline

---

**Built with ❤️ following best practices from Stripe, Vercel, Linear, OpenAI, Supabase, and Neon**

*License: MIT | Version: 0.1.0 | Status: Foundation Complete*
- [ ] CI/CD Pipeline

## License

Proprietary - All rights reserved