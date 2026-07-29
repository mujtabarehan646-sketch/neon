-- Migration: 002_create_users_table
-- Created: 2024-01-15
-- Description: Creates the users table for authentication and authorization

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email CITEXT NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    status user_status NOT NULL DEFAULT 'active',
    role VARCHAR(20) NOT NULL DEFAULT 'member',
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    
    -- Constraints
    CONSTRAINT users_email_unique UNIQUE (email, deleted_at),
    CONSTRAINT users_role_check CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
    CONSTRAINT users_organization_fk FOREIGN KEY (organization_id) REFERENCES organizations(id)
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_organization_id ON users(organization_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON users(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_created_at ON users(created_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_last_login ON users(last_login_at) WHERE last_login_at IS NOT NULL AND deleted_at IS NULL;

-- Composite index for common queries
CREATE INDEX idx_users_org_status ON users(organization_id, status) WHERE deleted_at IS NULL;

-- Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see other users in their organization
CREATE POLICY user_org_isolation_policy ON users
    FOR ALL
    USING (
        organization_id = current_setting('app.current_organization_id', true)::UUID
        OR current_setting('app.is_admin', true)::BOOLEAN = TRUE
    );

-- Policy: Users can only update their own profile (unless admin)
CREATE POLICY user_self_update_policy ON users
    FOR UPDATE
    USING (
        id = current_setting('app.current_user_id', true)::UUID
        OR current_setting('app.is_admin', true)::BOOLEAN = TRUE
    );

-- Trigger to update updated_at timestamp
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to check if user is first in organization (for owner role assignment)
CREATE OR REPLACE FUNCTION check_first_user_in_org()
RETURNS TRIGGER AS $$
DECLARE
    user_count INTEGER;
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT COUNT(*) INTO user_count
        FROM users
        WHERE organization_id = NEW.organization_id
        AND deleted_at IS NULL;
        
        IF user_count = 0 THEN
            NEW.role := 'owner';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-assign owner role to first user
CREATE TRIGGER set_first_user_as_owner
    BEFORE INSERT ON users
    FOR EACH ROW
    EXECUTE FUNCTION check_first_user_in_org();

COMMENT ON TABLE users IS 'User accounts for authentication and authorization';
COMMENT ON COLUMN users.id IS 'Primary key, UUID';
COMMENT ON COLUMN users.email IS 'Unique email address (case-insensitive)';
COMMENT ON COLUMN users.password_hash IS 'Argon2id hashed password';
COMMENT ON COLUMN users.first_name IS 'User first name';
COMMENT ON COLUMN users.last_name IS 'User last name';
COMMENT ON COLUMN users.status IS 'Account status (active/inactive/suspended/deleted)';
COMMENT ON COLUMN users.role IS 'RBAC role (owner/admin/member/viewer)';
COMMENT ON COLUMN users.organization_id IS 'Foreign key to organization';
COMMENT ON COLUMN users.email_verified IS 'Email verification status';
COMMENT ON COLUMN users.last_login_at IS 'Last successful login timestamp';
COMMENT ON COLUMN users.deleted_at IS 'Soft delete timestamp';
