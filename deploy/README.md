# Rental production runbook

## AWS Lightsail

Use one Linux x86_64 instance in Mumbai with an attached static IPv4 address. Check current prices for the plan, snapshots, domain and transfer before purchase. Allow at least 4 GB RAM for local image builds or build the image on a larger runner. This single host has downtime during outages and some releases. PostgreSQL and validated uploads live in Docker volumes on the system disk. Cloudinary is optional and needs separate asset backups if enabled.

1. Create an Ubuntu instance, enable daily automatic snapshots, attach the static IP and point the site's A record to it. Allow TCP 80 and 443 publicly. Restrict SSH to operator addresses. Keep PostgreSQL and port 3000 private. Enable OS updates. Configure a Lightsail failed status check alarm and verify the alert email. Set a billing budget.
2. Install Docker Engine with Compose v2, Git and OpenSSL. Check out a reviewed commit in /opt/CarRental under a trusted deployment account with Docker access. Run from the repository root, replacing the sample hostname.

       ./deploy/operations.sh init rentals.example.org

3. Keep deploy/.env and deploy/.env.root private, backed up in a password manager. The init command generates credentials once. In deploy/.env set SMTP, Razorpay and GOOGLE_SITE_VERIFICATION from .env.example as needed. Keep test gateway credentials until reviewed. The public URL comes from DOMAIN. Never copy development data or secret files into an image.
4. Run the following commands. The deployment applies migrations without seeding demo cars.

       ./deploy/operations.sh deploy
       docker compose -f deploy/compose.yaml ps
       curl -fsS https://rentals.example.org/api/health

5. Open /admin/setup over HTTPS with ADMIN_BOOTSTRAP_TOKEN. After setup, remove that variable and recreate the app. Configure real company details and the international WhatsApp number, policy and vehicles. Verify email delivery, booking, cancellation and a signed test webhook at /api/payments/razorpay/webhook. Switch to live keys and the corresponding webhook secret only after approval. Verify the domain in Search Console and submit /sitemap.xml.
6. Set the GitHub Actions repository variable RENTAL_HOST to the hostname alone. Run Check rental site manually, enable Actions failure notifications and confirm receipt. The half-hourly scheduled job runs from the default branch and may be delayed. Check disk usage and backup age daily.
7. Install these entries in the deployment account's crontab on a UTC server with cron enabled. Configure cron error delivery. Confirm the first backup before accepting bookings.

       PATH=/usr/local/bin:/usr/bin:/bin
       */5 * * * * /opt/CarRental/deploy/operations.sh expire
       15 19 * * * /opt/CarRental/deploy/operations.sh backup

## Recovery

Each successful backup retains about seven daily local database and photo archives. Local copies alone cannot survive instance loss. Schedule the Lightsail snapshot after the dump, verify the snapshot in AWS and keep an encrypted independent copy off the instance. Daily backups can lose up to a day of changes. Review payment provider records before resuming service. Never run two copies against live payment callbacks.

For a restore drill use an isolated host with the same code and fresh init credentials. Leave external services disconnected. From deploy/ start an empty database and restore a matched backup directory. Keep the app stopped until both commands finish.

    docker compose up -d --wait db
    docker compose exec -T db pg_restore -U rental_app -d rental --no-owner --no-acl --exit-on-error < "$BACKUP/rental.dump"
    docker compose build app
    docker compose run --rm -T app tar xzf - -C storage < "$BACKUP/uploads.tar.gz"
    docker compose up -d --wait app

Verify vehicle images, booking counts, monthly totals and the latest invoice. For production recovery rotate credentials, verify TLS and DNS, then start the proxy and resume scheduled jobs. Take a fresh backup before every release. Roll back to the previous commit only with a compatible database schema.

## Provisioning with CloudFormation

For step 1, deploy deploy/lightsail.yaml through CloudFormation in ap-south-1. Supply an existing regional Lightsail key pair, your public SSH client IPv4 address, an available Ubuntu blueprint and a reviewed IPv4 Linux bundle ID. Confirm costs before executing the change set. Check PublicAddress in stack outputs and verify the firewall and automatic snapshot schedule (21:00 UTC). The template retains the server and address on stack deletion to preserve data. Retained resources may continue billing. Remove them manually only after exporting and verifying backups.

The stack provisions infrastructure only. The application deployment, DNS, monitoring notifications and cron schedule are separate steps above. For a fresh clone with restrictive file permissions run chmod 755 deploy/init-db.sh and chmod 644 deploy/Caddyfile before the isolated restore drill.
