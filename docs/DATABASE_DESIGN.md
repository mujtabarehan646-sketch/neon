# Database Design Document
## Hermes AI Operating System

**Version:** 1.0.0  
**Status:** Foundation Phase  
**Last Updated:** 2024  
**Owner:** Database Architecture Team  

---

## 1. Database Strategy Overview

### 1.1 Architectural Decisions

**Primary Database:** PostgreSQL 16+

**Rationale:**
- ACID compliance for financial and audit data
- Advanced features (JSONB, RLS, full-text search)
- Mature replication and high-availability solutions
- Strong typing and schema enforcement
- Excellent TypeScript/Node.js ecosystem support

**Database Per Service Pattern:**
Each microservice owns its database schema with no cross-service direct access.

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Identity   │     │    Core     │     │   Agent     │
│   Schema    │     │   Schema    │     │   Schema    │
│             │     │             │     │             │
│ - users     │     │ - orgs      │     │ - agents    │
│ - roles     │     │ - workspaces│     │ - workflows │
│ - sessions  │     │ - members   │     │ - tasks     │
│ - api_keys  │     │ - audit_log │     │ - events    │
└─────────────┘     └─────────────┘     └─────────────┘
```

### 1.2 Multi-Tenancy Strategy

**Approach:** Discriminator Column + Row-Level Security (RLS)

**Benefits:**
- Single database cluster (cost effective)
- Easy to implement and maintain
- PostgreSQL native RLS provides strong isolation
- Simplifies backup and migration
- Allows tenant-specific optimizations

**Implementation:**
```sql
-- All tenant tables include tenant_id column
-- RLS policies enforce isolation at database level
-- Application sets tenant context per connection
```

### 1.3 Naming Conventions

| Object | Convention | Example |
|--------|------------|---------|
| Tables | snake_case, plural | `users`, `api_keys` |
| Columns | snake_case, singular | `created_at`, `user_id` |
| Primary Keys | `id` (UUID) | `id UUID PRIMARY KEY` |
| Foreign Keys | `{table}_id` | `organization_id` |
| Indexes | `idx_{table}_{columns}` | `idx_users_email` |
| Unique Constraints | `uq_{table}_{columns}` | `uq_users_email` |
| Check Constraints | `chk_{table}_{column}` | `chk_users_email_format` |
| Triggers | `trg_{table}_{action}` | `trg_users_updated_at` |

---

## 2. Core Schemas

### 2.1 Identity Schema

```sql
-- ============================================================================
-- IDENTITY SERVICE SCHEMA
-- ============================================================================

-- Organizations: Top-level tenant container
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    plan VARCHAR(50) NOT NULL DEFAULT 'free',
    settings JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Workspaces: Isolated environments within organizations
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    settings JSONB NOT NULL DEFAULT '{}',
    quotas JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    
    UNIQUE(organization_id, slug)
);

-- Users: Platform users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    email_verified_at TIMESTAMPTZ,
    password_hash VARCHAR(255),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url TEXT,
    timezone VARCHAR(100) DEFAULT 'UTC',
    locale VARCHAR(10) DEFAULT 'en',
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    last_login_at TIMESTAMPTZ,
    last_login_ip INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    
    CONSTRAINT chk_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Organization Members: Many-to-many between users and organizations
CREATE TABLE organization_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id),
    invited_by UUID REFERENCES users(id),
    invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    joined_at TIMESTAMPTZ,
    status VARCHAR(50) NOT NULL DEFAULT 'invited',
    
    UNIQUE(organization_id, user_id)
);

-- Workspace Members: Many-to-many between users and workspaces
CREATE TABLE workspace_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id),
    added_by UUID REFERENCES users(id),
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    
    UNIQUE(workspace_id, user_id)
);

-- Roles: RBAC roles
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system BOOLEAN NOT NULL DEFAULT false,
    permissions JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(name)
);

-- API Keys: For programmatic access
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key_hash VARCHAR(255) NOT NULL,
    key_prefix VARCHAR(20) NOT NULL, -- For display purposes
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    scopes JSONB NOT NULL DEFAULT '[]',
    rate_limit INTEGER,
    expires_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    last_used_ip INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    revoked_reason VARCHAR(255)
);

-- Sessions: User sessions
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    refreshed_at TIMESTAMPTZ
);

-- MFA Methods: Multi-factor authentication
CREATE TABLE mfa_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'totp', 'sms', 'email'
    secret_encrypted BYTEA,
    phone_number_encrypted BYTEA,
    email VARCHAR(255),
    is_primary BOOLEAN NOT NULL DEFAULT false,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ
);

-- Audit Log: All security-relevant actions
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    correlation_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE UNIQUE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_status ON organizations(status);
CREATE INDEX idx_workspaces_org ON workspaces(organization_id);
CREATE INDEX idx_workspaces_status ON workspaces(status);
CREATE INDEX idx_org_members_org ON organization_members(organization_id);
CREATE INDEX idx_org_members_user ON organization_members(user_id);
CREATE INDEX idx_workspace_members_ws ON workspace_members(workspace_id);
CREATE INDEX idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX idx_api_keys_org ON api_keys(organization_id);
CREATE INDEX idx_api_keys_user ON api_keys(user_id);
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
CREATE INDEX idx_mfa_methods_user ON mfa_methods(user_id);
CREATE INDEX idx_audit_logs_org ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);

-- Composite index for common queries
CREATE INDEX idx_audit_logs_org_created ON audit_logs(organization_id, created_at DESC);
CREATE INDEX idx_org_members_org_status ON organization_members(organization_id, status);
```

### 2.2 Agent Schema

```sql
-- ============================================================================
-- AGENT SERVICE SCHEMA
-- ============================================================================

-- Agents: Registered AI agents
CREATE TABLE agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(100) NOT NULL, -- 'llm', 'workflow', 'custom'
    status VARCHAR(50) NOT NULL DEFAULT 'inactive',
    version VARCHAR(50) NOT NULL DEFAULT '1.0.0',
    capabilities JSONB NOT NULL DEFAULT '[]',
    configuration JSONB NOT NULL DEFAULT '{}',
    model_provider VARCHAR(100),
    model_name VARCHAR(255),
    temperature DECIMAL(3,2) DEFAULT 0.7,
    max_tokens INTEGER,
    system_prompt TEXT,
    metadata JSONB DEFAULT '{}',
    created_by UUID NOT NULL,
    updated_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    
    CONSTRAINT chk_agents_temperature CHECK (temperature >= 0 AND temperature <= 2)
);

-- Agent Versions: Version history for agents
CREATE TABLE agent_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    version VARCHAR(50) NOT NULL,
    configuration_snapshot JSONB NOT NULL,
    changelog TEXT,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(agent_id, version)
);

-- Workflows: Defined agent workflows
CREATE TABLE workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    definition JSONB NOT NULL, -- Workflow DAG definition
    triggers JSONB DEFAULT '[]',
    variables JSONB DEFAULT '{}',
    timeout_seconds INTEGER DEFAULT 3600,
    retry_policy JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_by UUID NOT NULL,
    updated_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Workflow Executions: Runtime execution records
CREATE TABLE workflow_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES workflows(id),
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    input JSONB,
    output JSONB,
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Workflow Steps: Individual step executions
CREATE TABLE workflow_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id UUID NOT NULL REFERENCES workflow_executions(id) ON DELETE CASCADE,
    step_name VARCHAR(255) NOT NULL,
    step_type VARCHAR(100) NOT NULL,
    agent_id UUID REFERENCES agents(id),
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    input JSONB,
    output JSONB,
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tasks: Individual agent tasks
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    agent_id UUID NOT NULL REFERENCES agents(id),
    parent_task_id UUID REFERENCES tasks(id),
    workflow_execution_id UUID REFERENCES workflow_executions(id),
    type VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    priority INTEGER NOT NULL DEFAULT 5,
    input JSONB NOT NULL,
    output JSONB,
    error_message TEXT,
    scheduled_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    timeout_at TIMESTAMPTZ,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_agents_org ON agents(organization_id);
CREATE INDEX idx_agents_ws ON agents(workspace_id);
CREATE INDEX idx_agents_status ON agents(status);
CREATE INDEX idx_agents_type ON agents(type);
CREATE INDEX idx_agent_versions_agent ON agent_versions(agent_id);
CREATE INDEX idx_workflows_org ON workflows(organization_id);
CREATE INDEX idx_workflows_ws ON workflows(workspace_id);
CREATE INDEX idx_workflows_status ON workflows(status);
CREATE INDEX idx_workflow_executions_workflow ON workflow_executions(workflow_id);
CREATE INDEX idx_workflow_executions_status ON workflow_executions(status);
CREATE INDEX idx_workflow_executions_created ON workflow_executions(created_at DESC);
CREATE INDEX idx_workflow_steps_execution ON workflow_steps(execution_id);
CREATE INDEX idx_workflow_steps_status ON workflow_steps(status);
CREATE INDEX idx_tasks_org ON tasks(organization_id);
CREATE INDEX idx_tasks_ws ON tasks(workspace_id);
CREATE INDEX idx_tasks_agent ON tasks(agent_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority DESC);
CREATE INDEX idx_tasks_scheduled ON tasks(scheduled_at) WHERE status = 'pending';
CREATE INDEX idx_tasks_timeout ON tasks(timeout_at) WHERE status = 'running';
```

### 2.3 Events Schema

```sql
-- ============================================================================
-- MESSAGING/EVENT SERVICE SCHEMA
-- ============================================================================

-- Event Store: Append-only event log (Event Sourcing)
CREATE TABLE event_store (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(255) NOT NULL,
    aggregate_type VARCHAR(100) NOT NULL,
    aggregate_id UUID NOT NULL,
    sequence_number BIGINT NOT NULL,
    correlation_id UUID,
    causation_id UUID,
    tenant_id UUID NOT NULL,
    payload JSONB NOT NULL,
    metadata JSONB DEFAULT '{}',
    version VARCHAR(20) NOT NULL DEFAULT '1.0',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(aggregate_type, aggregate_id, sequence_number)
);

-- Event Subscriptions: Registered event consumers
CREATE TABLE event_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    event_types JSONB NOT NULL, -- Array of event types to subscribe to
    filter JSONB DEFAULT '{}', -- Optional filter conditions
    endpoint_url TEXT NOT NULL,
    headers JSONB DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT true,
    delivery_guarantee VARCHAR(50) DEFAULT 'at-least-once',
    retry_policy JSONB DEFAULT '{"max_retries": 3, "backoff": "exponential"}',
    dead_letter_queue VARCHAR(255),
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Event Delivery Log: Track event delivery status
CREATE TABLE event_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID NOT NULL REFERENCES event_subscriptions(id),
    event_id UUID NOT NULL REFERENCES event_store(id),
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    attempts INTEGER NOT NULL DEFAULT 0,
    last_attempt_at TIMESTAMPTZ,
    next_retry_at TIMESTAMPTZ,
    response_code INTEGER,
    response_body TEXT,
    error_message TEXT,
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dead Letter Queue: Failed events for manual review
CREATE TABLE dead_letter_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_event_id UUID,
    subscription_id UUID REFERENCES event_subscriptions(id),
    event_type VARCHAR(255) NOT NULL,
    payload JSONB NOT NULL,
    error_message TEXT NOT NULL,
    failure_count INTEGER NOT NULL DEFAULT 1,
    last_failure_at TIMESTAMPTZ NOT NULL,
    resolved BOOLEAN NOT NULL DEFAULT false,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_event_store_aggregate ON event_store(aggregate_type, aggregate_id, sequence_number);
CREATE INDEX idx_event_store_type ON event_store(event_type);
CREATE INDEX idx_event_store_tenant ON event_store(tenant_id);
CREATE INDEX idx_event_store_created ON event_store(created_at DESC);
CREATE INDEX idx_event_store_correlation ON event_store(correlation_id);
CREATE INDEX idx_event_subscriptions_active ON event_subscriptions(is_active) WHERE is_active = true;
CREATE INDEX idx_event_deliveries_subscription ON event_deliveries(subscription_id);
CREATE INDEX idx_event_deliveries_status ON event_deliveries(status);
CREATE INDEX idx_event_deliveries_retry ON event_deliveries(next_retry_at) WHERE status = 'pending';
CREATE INDEX idx_dead_letter_queue_unresolved ON dead_letter_queue(resolved) WHERE resolved = false;
```

---

## 3. Row-Level Security Implementation

```sql
-- ============================================================================
-- ROW-LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS on all tenant-scoped tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_store ENABLE ROW LEVEL SECURITY;

-- Organization policy: Users can only see organizations they're members of
CREATE POLICY org_isolation ON organizations
    USING (
        id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = current_setting('app.current_user_id')::uuid
            AND status = 'active'
        )
        OR current_setting('app.is_service_account', true)::boolean = true
    );

-- Workspace policy: Users can only see workspaces in their organizations
CREATE POLICY workspace_isolation ON workspaces
    USING (
        organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = current_setting('app.current_user_id')::uuid
            AND status = 'active'
        )
        OR current_setting('app.is_service_account', true)::boolean = true
    );

-- Agents policy: Workspace-level isolation
CREATE POLICY agent_isolation ON agents
    USING (
        workspace_id IN (
            SELECT workspace_id 
            FROM workspace_members 
            WHERE user_id = current_setting('app.current_user_id')::uuid
            AND status = 'active'
        )
        OR current_setting('app.is_service_account', true)::boolean = true
    );

-- Audit logs: Organization-level access
CREATE POLICY audit_log_isolation ON audit_logs
    USING (
        organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = current_setting('app.current_user_id')::uuid
        )
        OR current_setting('app.is_service_account', true)::boolean = true
    );

-- Event store: Tenant-level isolation
CREATE POLICY event_store_isolation ON event_store
    USING (
        tenant_id = current_setting('app.current_tenant_id')::uuid
        OR current_setting('app.is_service_account', true)::boolean = true
    );
```

---

## 4. Partitioning Strategy

### 4.1 Time-Based Partitioning

For high-volume tables, implement declarative partitioning:

```sql
-- Audit logs partitioned by month
CREATE TABLE audit_logs (
    -- same columns as above
) PARTITION BY RANGE (created_at);

-- Create monthly partitions
CREATE TABLE audit_logs_2024_01 PARTITION OF audit_logs
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
CREATE TABLE audit_logs_2024_02 PARTITION OF audit_logs
    FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');
-- ... continue for each month

-- Event store partitioned by aggregate type and time
CREATE TABLE event_store (
    -- same columns as above
) PARTITION BY LIST (aggregate_type);

CREATE TABLE event_store_agent PARTITION OF event_store
    FOR VALUES IN ('agent');
CREATE TABLE event_store_workflow PARTITION OF event_store
    FOR VALUES IN ('workflow');
CREATE TABLE event_store_user PARTITION OF event_store
    FOR VALUES IN ('user');
```

---

## 5. Indexing Strategy

### 5.1 General Principles

1. **Primary Keys:** Always UUID for distributed systems compatibility
2. **Foreign Keys:** Always indexed for join performance
3. **Filter Columns:** Index columns frequently used in WHERE clauses
4. **Sort Columns:** Index columns used in ORDER BY
5. **Composite Indexes:** Create for common query patterns
6. **Partial Indexes:** Use for filtered queries (e.g., `WHERE deleted_at IS NULL`)
7. **Covering Indexes:** Include frequently selected columns

### 5.2 Index Maintenance

```sql
-- Regular index maintenance (weekly)
REINDEX TABLE CONCURRENTLY users;
REINDEX TABLE CONCURRENTLY audit_logs;

-- Analyze tables for query planner optimization (daily)
ANALYZE users;
ANALYZE audit_logs;
ANALYZE event_store;
```

---

## 6. Connection Pooling

### 6.1 PgBouncer Configuration

```ini
[databases]
hermes_identity = host=localhost port=5432 dbname=hermes_identity
hermes_core = host=localhost port=5432 dbname=hermes_core
hermes_agent = host=localhost port=5432 dbname=hermes_agent

[pgbouncer]
pool_mode = transaction
max_client_conn = 10000
default_pool_size = 20
min_pool_size = 5
reserve_pool_size = 5
reserve_pool_timeout = 3
server_lifetime = 3600
server_idle_timeout = 600
```

---

## 7. Backup & Recovery

### 7.1 Backup Strategy

```bash
# Continuous WAL archiving
archive_mode = on
archive_command = 'wal-g wal-push %p'

# Daily base backups
0 2 * * * wal-g backup-push /var/lib/postgresql/data

# Point-in-time recovery configuration
recovery_target_time = '2024-01-15 14:30:00'
restore_command = 'wal-g wal-fetch %f %p'
```

### 7.2 RPO/RTO Targets

| Scenario | RPO | RTO |
|----------|-----|-----|
| Single instance failure | 0 | < 30s |
| Database node failure | < 1 min | < 2 min |
| Region failure | < 5 min | < 15 min |
| Catastrophic loss | < 1 hour | < 4 hours |

---

## 8. Migration Strategy

### 8.1 Version Control

All migrations are version-controlled and applied via:

```bash
# Using a migration tool like node-pg-migrate or flyway
migrations/
├── 001_create_organizations.sql
├── 002_create_users.sql
├── 003_create_rls_policies.sql
└── ...
```

### 8.2 Migration Rules

1. **Backward Compatible:** New migrations must not break existing code
2. **Rollforward Only:** No rollbacks in production; fix forward
3. **Test in Staging:** All migrations tested in staging first
4. **Zero Downtime:** Use concurrent index creation, additive changes first
5. **Data Backfill:** Separate migration for data backfill if needed

---

## 9. Performance Optimization

### 9.1 Query Optimization

```sql
-- Use EXPLAIN ANALYZE for query planning
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT * FROM audit_logs 
WHERE organization_id = $1 
AND created_at > $2
ORDER BY created_at DESC
LIMIT 100;

-- Avoid N+1 queries with proper joins
-- Use materialized views for complex aggregations
-- Implement query result caching at application layer
```

### 9.2 Connection Management

```typescript
// Application-level connection pool configuration
{
  max: 20,                    // Maximum connections
  min: 5,                     // Minimum connections
  idleTimeoutMillis: 30000,   // Close idle connections after 30s
  connectionTimeoutMillis: 5000, // Fail fast if no connection available
  statement_timeout: 30000,   // Cancel long-running queries
  query_timeout: 60000        // Overall query timeout
}
```

---

## 10. Security Considerations

### 10.1 Data Encryption

```sql
-- Enable encryption at rest (PostgreSQL TDE or filesystem)
-- Use pgcrypto for column-level encryption

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Encrypt sensitive columns
CREATE TABLE secrets (
    id UUID PRIMARY KEY,
    value_encrypted BYTEA NOT NULL,
    -- encryption handled at application layer with KMS
);
```

### 10.2 Access Control

```sql
-- Least privilege database users
CREATE ROLE hermes_app WITH LOGIN PASSWORD '...';
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO hermes_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO hermes_app;

-- Read-only analytics user
CREATE ROLE hermes_analytics WITH LOGIN PASSWORD '...';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO hermes_analytics;
```

---

## 11. Monitoring Queries

```sql
-- Active connections by state
SELECT state, count(*) 
FROM pg_stat_activity 
GROUP BY state;

-- Long-running queries
SELECT pid, now() - pg_stat_activity.query_start AS duration, query
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes'
AND state = 'active';

-- Table sizes
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Index usage statistics
SELECT 
    schemaname,
    relname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan ASC;

-- Cache hit ratio
SELECT 
    sum(heap_blks_hit) / (sum(heap_blks_hit) + sum(heap_blks_read)) AS ratio
FROM pg_statio_user_tables;
```

---

## 12. Appendix

### 12.1 ER Diagram Summary

```
organizations (1) ──────< workspaces (N)
     │                        │
     │                        │
     ▼                        ▼
organization_members      workspace_members
     │                        │
     │                        │
     ▼                        ▼
users (N) ────────────────────┘

agents (N) ──────< tasks (N)
     │
     ▼
agent_versions (N)

workflows (N) ────< workflow_executions (N)
                       │
                       ▼
                  workflow_steps (N)

event_store (N) ────< event_deliveries (N)
     │
     ▼
event_subscriptions (1)
```

### 12.2 Related Documents

- [PRD](./PRD.md)
- [System Architecture](./SYSTEM_ARCHITECTURE.md)
- [Engineering Standards](./ENGINEERING_STANDARDS.md)

---

*This document evolves with the database schema. All schema changes require database architecture review.*
