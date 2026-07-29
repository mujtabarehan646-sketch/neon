-- Migration: 001_create_users_table.sql
-- Creates the core users table with multi-tenancy and RBAC support

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum for user roles
CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'member', 'viewer');

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'member',
    tenant_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true,
    
    -- Constraints
    CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT valid_role CHECK (role IN ('super_admin', 'admin', 'member', 'viewer'))
);

-- Create indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Add comment
COMMENT ON TABLE users IS 'Core user table with multi-tenancy and RBAC support';
COMMENT ON COLUMN users.id IS 'Unique identifier for the user';
COMMENT ON COLUMN users.email IS 'User email address (unique, indexed)';
COMMENT ON COLUMN users.password_hash IS 'Argon2id hashed password';
COMMENT ON COLUMN users.role IS 'User role for RBAC (super_admin, admin, member, viewer)';
COMMENT ON COLUMN users.tenant_id IS 'Multi-tenant identifier for data isolation';
COMMENT ON COLUMN users.is_active IS 'Soft delete flag';

-- Enable Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only see users from their own tenant
CREATE POLICY tenant_isolation_policy ON users
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant')::UUID);

-- RLS Policy: Only admins and super_admins can modify users
CREATE POLICY role_based_access_policy ON users
    FOR UPDATE
    USING (
        current_setting('app.current_user_role') IN ('super_admin', 'admin')
    );

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create initial super admin (password: change-me-in-production)
-- Note: This is a placeholder - in production, use environment variables or secrets manager
INSERT INTO users (email, password_hash, role, tenant_id)
VALUES (
    'admin@hermes.ai',
    '$argon2id$v=19$m=65536,t=3,p=4$examplehash$examplekey',
    'super_admin',
    '00000000-0000-0000-0000-000000000001'
)
ON CONFLICT (email) DO NOTHING;
