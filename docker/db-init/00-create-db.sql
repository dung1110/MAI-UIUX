-- Database will be created by POSTGRES_DB env var in docker-compose
-- This script runs additional setup if needed

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;
