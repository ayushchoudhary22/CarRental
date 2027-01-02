#!/usr/bin/env bash
set -euo pipefail
psql -v ON_ERROR_STOP=1 --username postgres --dbname rental <<'SQL'
\getenv password RENTAL_PASSWORD
CREATE ROLE rental_app LOGIN PASSWORD :'password';
ALTER DATABASE rental OWNER TO rental_app;
ALTER SCHEMA public OWNER TO rental_app;
SQL
