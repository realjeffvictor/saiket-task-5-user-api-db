# Task 5: Database Integration — User REST API (PostgreSQL)

**Program:** SaiKet Systems Full Stack Development Internship

## Overview
Extends the Task 4 Express User REST API (`name`, `email`, `age`) with persistent **PostgreSQL** storage using parameterized SQL queries (`pg` pool), unique email constraints, and SQL schema/seed scripts.

## Setup
```bash
npm install
cp .env.example .env
# Add your PostgreSQL DATABASE_URL in .env
psql "$DATABASE_URL" -f sql/schema.sql
psql "$DATABASE_URL" -f sql/seed.sql
npm run dev
