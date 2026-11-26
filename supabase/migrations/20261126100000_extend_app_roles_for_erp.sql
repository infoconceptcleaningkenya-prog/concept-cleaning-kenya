-- Extend the shared role enum for ERP staff capabilities.
-- This is a separate migration so subsequent migrations can safely use the new values.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'agent';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'super_admin';
