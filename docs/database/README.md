# Database Architecture

## Overview

Hermes AI OS uses **PostgreSQL** as the primary database with a carefully designed schema optimized for:
- Multi-tenancy (organization isolation)
- High performance at scale
- Data integrity and consistency
- Audit trails and compliance
- Flexible JSON storage for AI agent configurations

## Design Principles

1. **Every table has `id`, `created_at`, `updated_at`**
2. **Soft deletes via `deleted_at`** for audit trails
3. **Foreign keys with cascading rules** for referential integrity
4. **Indexes on all foreign keys** for query performance
5. **Partial indexes** for filtered queries
6. **Row-level security** for multi-tenant isolation
7. **JSONB columns** for flexible metadata

## Entity Relationship Diagram

```
┌─────────────────────┐       ┌─────────────────────┐
│    organizations    │       │      users          │
├─────────────────────┤       ├─────────────────────┤
│ id (PK)             │       │ id (PK)             │
│ name                │       │ email               │
│ slug (unique)       │       │ password_hash       │
│ plan                │       │ status              │
│ settings (jsonb)    │       │ metadata (jsonb)    │
│ created_at          │       │ created_at          │
│ updated_at          │       │ updated_at          │
│ deleted_at          │       │ deleted_at          │
└─────────────────────┘       └─────────────────────┘
         ▲                              │
         │                              │
         │                              │
         │         ┌────────────────────▼────────────────────┐
         │         │           organization_members          │
         │         ├─────────────────────────────────────────┤
         │         │ id (PK)                                 │
         │         │ organization_id (FK → organizations)    │
         │         │ user_id (FK → users)                    │
         │         │ role_id (FK → roles)                    │
         │         │ invited_by (FK → users)                 │
         │         │ status                                  │
         │         │ created_at                              │
         │         │ updated_at                              │
         └─────────┴─────────────────────────────────────────┘
                   │
                   │
         ┌─────────▼──────────┐
         │       roles        │
         ├────────────────────┤
         │ id (PK)            │
         │ organization_id    │
         │ name               │
         │ permissions (jsonb)│
         │ is_system          │
         │ created_at         │
         │ updated_at         │
         └────────────────────┘

┌─────────────────────┐       ┌─────────────────────┐
│      agents         │       │     agent_teams     │
├─────────────────────┤       ├─────────────────────┤
│ id (PK)             │◄──────│ id (PK)             │
│ organization_id (FK)│       │ organization_id (FK)│
│ name                │       │ name                │
│ type                │       │ description         │
│ config (jsonb)      │       │ member_ids (uuid[]) │
│ status              │       │ created_at          │
│ capabilities (jsonb)│       │ updated_at          │
│ metadata (jsonb)    │       └─────────────────────┘
│ created_at          │
│ updated_at          │       ┌─────────────────────┐
│ deleted_at          │       │    agent_skills     │
└─────────────────────┘       ├─────────────────────┤
         ▲                    │ id (PK)             │
         │                    │ agent_id (FK)       │
         │                    │ skill_type          │
         │                    │ proficiency         │
         │                    │ metadata (jsonb)    │
         │                    └─────────────────────┘
         │
┌────────▼──────────┐
│   conversations   │
├───────────────────┤
│ id (PK)           │
│ organization_id   │
│ agent_id (FK)     │
│ user_id (FK)      │
│ status            │
│ context (jsonb)   │
│ metadata (jsonb)  │
│ created_at        │
│ updated_at        │
└───────────────────┘
         │
         │
┌────────▼──────────┐
│     messages      │
├───────────────────┤
│ id (PK)           │
│ conversation_id   │
│ sender_type       │
│ sender_id         │
│ content (text)    │
│ content_json (jb) │
│ attachments (jsonb│
│ metadata (jsonb)  │
│ created_at        │
└───────────────────┘

┌─────────────────────┐       ┌─────────────────────┐
│       tasks         │       │    task_assignees   │
├─────────────────────┤       ├─────────────────────┤
│ id (PK)             │       │ id (PK)             │
│ organization_id     │       │ task_id (FK)        │
│ title               │       │ agent_id (FK)       │
│ description         │       │ role                │
│ status              │       │ assigned_at         │
│ priority            │       │ completed_at        │
│ due_date            │       └─────────────────────┘
│ config (jsonb)      │
│ result (jsonb)      │       ┌─────────────────────┐
│ parent_task_id (FK) │       │   task_dependencies │
│ workflow_id (FK)    │       ├─────────────────────┤
│ created_at          │       │ id (PK)             │
│ updated_at          │       │ task_id (FK)        │
│ deleted_at          │       │ depends_on_task_id  │
└─────────────────────┘       │ dependency_type     │
                              └─────────────────────┘

┌─────────────────────┐
│     workflows       │
├─────────────────────┤
│ id (PK)             │
│ organization_id     │
│ name                │
│ description         │
│ definition (jsonb)  │
│ trigger_config (jb) │
│ status              │
│ version             │
│ created_at          │
│ updated_at          │
│ deleted_at          │
└─────────────────────┘

┌─────────────────────┐       ┌─────────────────────┐
│    domain_events    │       │     audit_logs      │
├─────────────────────┤       ├─────────────────────┤
│ id (PK)             │       │ id (PK)             │
│ event_type          │       │ organization_id     │
│ aggregate_type      │       │ user_id             │
│ aggregate_id        │       │ action              │
│ payload (jsonb)     │       │ resource_type       │
│ metadata (jsonb)    │       │ resource_id         │
│ occurred_at         │       │ previous_state (jb) │
│ processed_at        │       │ new_state (jsonb)   │
│ created_at          │       │ ip_address          │
└─────────────────────┘       │ user_agent          │
                              │ created_at          │
                              └─────────────────────┘
```

## Schema Definitions

### Core Tables

#### organizations

```sql
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    plan VARCHAR(50) NOT NULL DEFAULT 'free',
    settings JSONB NOT NULL DEFAULT '{}',
    billing_email VARCHAR(255),
    stripe_customer_id VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_deleted_at ON organizations(deleted_at) WHERE deleted_at IS NOT NULL;
```

#### users

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url TEXT,
    metadata JSONB NOT NULL DEFAULT '{}',
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
```

#### organization_members

```sql
CREATE TABLE organization_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID REFERENCES roles(id),
    invited_by UUID REFERENCES users(id),
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    joined_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(organization_id, user_id)
);

CREATE INDEX idx_org_members_org_id ON organization_members(organization_id);
CREATE INDEX idx_org_members_user_id ON organization_members(user_id);
CREATE INDEX idx_org_members_status ON organization_members(status);
```

#### roles

```sql
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    permissions JSONB NOT NULL DEFAULT '[]',
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(organization_id, name)
);

CREATE INDEX idx_roles_org_id ON roles(organization_id);
CREATE INDEX idx_roles_is_system ON roles(is_system);
```

#### agents

```sql
CREATE TABLE agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    config JSONB NOT NULL DEFAULT '{}',
    status VARCHAR(50) NOT NULL DEFAULT 'inactive',
    capabilities JSONB NOT NULL DEFAULT '[]',
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_agents_org_id ON agents(organization_id);
CREATE INDEX idx_agents_type ON agents(type);
CREATE INDEX idx_agents_status ON agents(status);
CREATE INDEX idx_agents_org_status ON agents(organization_id, status) WHERE deleted_at IS NULL;
```

#### conversations

```sql
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    context JSONB NOT NULL DEFAULT '{}',
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_conversations_org_id ON conversations(organization_id);
CREATE INDEX idx_conversations_agent_id ON conversations(agent_id);
CREATE INDEX idx_conversations_user_id ON conversations(user_id);
CREATE INDEX idx_conversations_status ON conversations(status);
```

#### messages

```sql
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_type VARCHAR(50) NOT NULL, -- 'user' | 'agent' | 'system'
    sender_id UUID,
    content TEXT NOT NULL,
    content_json JSONB,
    attachments JSONB NOT NULL DEFAULT '[]',
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_sender ON messages(sender_type, sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
```

#### tasks

```sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    priority INTEGER NOT NULL DEFAULT 0,
    due_date TIMESTAMPTZ,
    config JSONB NOT NULL DEFAULT '{}',
    result JSONB,
    parent_task_id UUID REFERENCES tasks(id),
    workflow_id UUID REFERENCES workflows(id),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_tasks_org_id ON tasks(organization_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_parent ON tasks(parent_task_id);
CREATE INDEX idx_tasks_workflow ON tasks(workflow_id);
CREATE INDEX idx_tasks_org_status ON tasks(organization_id, status) WHERE deleted_at IS NULL;
```

#### workflows

```sql
CREATE TABLE workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    definition JSONB NOT NULL,
    trigger_config JSONB NOT NULL DEFAULT '{}',
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    version INTEGER NOT NULL DEFAULT 1,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_workflows_org_id ON workflows(organization_id);
CREATE INDEX idx_workflows_status ON workflows(status);
```

#### domain_events

```sql
CREATE TABLE domain_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(255) NOT NULL,
    aggregate_type VARCHAR(255) NOT NULL,
    aggregate_id UUID NOT NULL,
    payload JSONB NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}',
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_domain_events_type ON domain_events(event_type);
CREATE INDEX idx_domain_events_aggregate ON domain_events(aggregate_type, aggregate_id);
CREATE INDEX idx_domain_events_occurred ON domain_events(occurred_at);
CREATE INDEX idx_domain_events_processed ON domain_events(processed_at) WHERE processed_at IS NULL;
```

#### audit_logs

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    previous_state JSONB,
    new_state JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_org_id ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
```

### Multi-Tenancy Implementation

#### Row-Level Security (RLS)

```sql
-- Enable RLS on all tenant tables
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY org_isolation_agents ON agents
    FOR ALL
    USING (organization_id = current_setting('app.current_organization')::UUID);

CREATE POLICY org_isolation_conversations ON conversations
    FOR ALL
    USING (organization_id = current_setting('app.current_organization')::UUID);

CREATE POLICY org_isolation_tasks ON tasks
    FOR ALL
    USING (organization_id = current_setting('app.current_organization')::UUID);
```

#### Setting Organization Context

```typescript
// In database connection middleware
async function setOrganizationContext(orgId: string): Promise<void> {
  await db.query(`SET app.current_organization = '${orgId}'`);
}
```

## Indexing Strategy

### Standard Indexes

```sql
-- Foreign key indexes (auto-created by some ORMs, but explicit is better)
CREATE INDEX idx_<table>_<fk_column> ON <table>(<fk_column>);

-- Status indexes for filtering
CREATE INDEX idx_<table>_status ON <table>(status);

-- Composite indexes for common query patterns
CREATE INDEX idx_agents_org_status ON agents(organization_id, status) 
    WHERE deleted_at IS NULL;
```

### Partial Indexes

```sql
-- Only index active records
CREATE INDEX idx_active_agents ON agents(organization_id, type) 
    WHERE deleted_at IS NULL AND status = 'active';

-- Index unprocessed events only
CREATE INDEX idx_unprocessed_events ON domain_events(event_type, occurred_at)
    WHERE processed_at IS NULL;
```

### GIN Indexes for JSONB

```sql
-- Full-text search on metadata
CREATE INDEX idx_agents_metadata_gin ON agents USING GIN (metadata jsonb_path_ops);

-- Query example:
SELECT * FROM agents 
WHERE metadata @> '{"type": "customer_support"}';
```

## Migrations

Migration files are stored in `database/migrations/`:

```
database/migrations/
├── 001_create_organizations.sql
├── 002_create_users.sql
├── 003_create_roles.sql
├── 004_create_organization_members.sql
├── 005_create_agents.sql
├── 006_create_conversations.sql
├── 007_create_messages.sql
├── 008_create_tasks.sql
├── 009_create_workflows.sql
├── 010_create_domain_events.sql
├── 011_create_audit_logs.sql
└── ...
```

### Migration Runner

```typescript
interface Migration {
  id: number;
  name: string;
  up(): Promise<void>;
  down(): Promise<void>;
}

class MigrationRunner {
  async migrate(direction: 'up' | 'down'): Promise<void> {
    // Transactional migrations
  }
}
```

## Connection Management

### Pool Configuration

```typescript
const poolConfig = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 50,                    // Maximum connections
  min: 5,                     // Minimum connections
  idleTimeoutMillis: 30000,   // Close idle connections after 30s
  connectionTimeoutMillis: 5000, // Fail fast if can't connect
  statement_timeout: 10000,   // Cancel long-running queries
};
```

### Read Replica Support

```typescript
interface DatabaseCluster {
  primary: Pool;
  replicas: Pool[];
}

class DatabaseRouter {
  getPool(operation: 'read' | 'write'): Pool {
    if (operation === 'write') {
      return this.cluster.primary;
    }
    // Round-robin read replicas
    const index = Math.floor(Math.random() * this.cluster.replicas.length);
    return this.cluster.replicas[index];
  }
}
```

## Backup & Recovery

### WAL Archiving

```bash
# postgresql.conf
wal_level = replica
archive_mode = on
archive_command = 'aws s3 cp %p s3://hermes-backups/wal/%f'
```

### Point-in-Time Recovery

```bash
# Restore to specific timestamp
pg_restore --dbname=hermes --target-time="2024-01-15 14:30:00" /backup/base
```

## Performance Tuning

### PostgreSQL Configuration

```conf
# Memory
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 16MB
maintenance_work_mem = 128MB

# Connections
max_connections = 200

# WAL
wal_buffers = 16MB
checkpoint_completion_target = 0.9

# Query Planning
random_page_cost = 1.1
effective_io_concurrency = 200
```

### Query Optimization

```sql
-- Use EXPLAIN ANALYZE for slow queries
EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM agents 
WHERE organization_id = $1 AND status = 'active';

-- Vacuum and analyze regularly
VACUUM ANALYZE agents;
```

## Monitoring

### Key Metrics

```sql
-- Connection usage
SELECT count(*) as used_connections 
FROM pg_stat_activity;

-- Long-running queries
SELECT pid, now() - pg_stat_activity.query_start AS duration, query
FROM pg_stat_activity
WHERE state = 'active'
ORDER BY duration DESC;

-- Table sizes
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## Security

### Encryption

```sql
-- Enable pgcrypto extension
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Encrypt sensitive data
INSERT INTO users (email, password_hash) 
VALUES ('user@example.com', crypt('password', gen_salt('bf')));
```

### Column-Level Permissions

```sql
-- Revoke access to sensitive columns
REVOKE SELECT (password_hash) ON users FROM app_user;
```

## Future Considerations

### Sharding Strategy

When scaling beyond single database capacity:

1. **Shard by organization_id** using Citus or custom routing
2. **Time-series partitioning** for events and logs
3. **Read replica expansion** for read-heavy workloads

### Data Archival

```sql
-- Partition messages by date
CREATE TABLE messages_2024_q1 PARTITION OF messages
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');

-- Archive old data to cold storage
```
