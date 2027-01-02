#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
case "${1:-}" in
  init)
    [[ ${2:-} =~ ^[a-zA-Z0-9.-]+\.[a-zA-Z]+$ ]] || exit 2
    set -C
    {
      echo "DOMAIN=$2"
      for key in DB_PASSWORD SESSION_SECRET CRON_SECRET ADMIN_BOOTSTRAP_TOKEN; do
        echo "$key=$(openssl rand -hex 32)"
      done
    } >.env
    echo "POSTGRES_PASSWORD=$(openssl rand -hex 32)" >.env.root
    ;;
  deploy)
    chmod 755 init-db.sh
    chmod 644 Caddyfile
    docker compose build app
    docker compose up -d --wait db
    docker compose run --rm app npm run prisma:deploy
    docker compose up -d --wait --wait-timeout 180
    ;;
  expire)
    docker compose exec -T app node -e 'fetch("http://127.0.0.1:3000/api/cron/expire-holds",{method:"POST",headers:{Authorization:"Bearer "+process.env.CRON_SECRET}}).then(r=>process.exit(r.ok?0:1))'
    ;;
  backup)
    mkdir -p backups
    tmp=$(mktemp -d backups/.pending.XXXXXXXX)
    docker compose exec -T db pg_dump -U postgres -Fc rental > "$tmp/rental.dump"
    docker compose exec -T db pg_restore --list < "$tmp/rental.dump" >/dev/null
    docker compose exec -T app tar czf - -C storage uploads > "$tmp/uploads.tar.gz"
    tar tzf "$tmp/uploads.tar.gz" >/dev/null
    mv "$tmp" "backups/$(date -u +%Y%m%dT%H%M%SZ)"
    find backups -mindepth 1 -maxdepth 1 -type d -name '20??????T??????Z' -mtime +6 -exec rm -r -- {} +
    ;;
  *) echo "Usage: $0 init hostname | deploy | backup | expire"; exit 2;;
esac
