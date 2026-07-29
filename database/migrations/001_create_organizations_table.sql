-- Migration: 001_create_organizations_table
-- Created: 2024-01-15
-- Description: Creates the organizations table for multi-tenancy

CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    plan organization_plan NOT NULL DEFAULT 'free',
    settings JSONB NOT NULL DEFAULT '{}',
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- Indexes for performance
CREATE INDEX idx_organizations_slug ON organizations(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_organizations_plan ON organizations(plan) WHERE deleted_at IS NULL;
CREATE INDEX idx_organizations_created_at ON organizations(created_at) WHERE deleted_at IS NULL;

-- Row Level Security (RLS)
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own organization
CREATE POLICY org_isolation_policy ON organizations
    FOR ALL
    USING (
        id = current_setting('app.current_organization_id', true)::UUID
        OR current_setting('app.is_admin', true)::BOOLEAN = TRUE
    );

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE organizations IS 'Organizations for multi-tenant isolation';
COMMENT ON COLUMN organizations.id IS 'Primary key, UUID';
COMMENT ON COLUMN organizations.name IS 'Organization display name';
COMMENT ON COLUMN organizations.slug IS 'Unique URL-friendly identifier';
COMMENT ON COLUMN organizations.plan IS 'Subscription plan tier';
COMMENT ON COLUMN organizations.settings IS 'Organization-specific settings';
COMMENT ON COLUMN organizations.metadata IS 'Additional metadata';
COMMENT ON COLUMN organizations.deleted_at IS 'Soft delete timestamp';
