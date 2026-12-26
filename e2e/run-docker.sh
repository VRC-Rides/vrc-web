#!/usr/bin/env bash
# Browser end-to-end run, all in Docker, no Stripe keys: real API (fake Stripe) + seeded
# demo data + production web build + Playwright (desktop and phone).
#
#   BACKEND_DIR=../vrc-backend DB_CONTAINER=vrc-test-db NETWORK=vrc-backend_default \
#   SCREENS_DIR=/some/temp/dir e2e/run-docker.sh
#
# Needs: a Postgres 16 container on NETWORK reachable as DB_HOST, and the backend test
# image (vrc-test:latest, built from vrc-backend's requirements). Screenshots go to
# SCREENS_DIR (outside the repo; never commit them).
set -euo pipefail
WEB_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_DIR="${BACKEND_DIR:-$WEB_DIR/../vrc-backend}"
NETWORK="${NETWORK:-vrc-backend_default}"
DB_CONTAINER="${DB_CONTAINER:-vrc-test-db}"
DB_HOST="${DB_HOST:-testdb}"
DB_USER="${DB_USER:-vrcrides}"
SCREENS_DIR="${SCREENS_DIR:-${TMPDIR:-/tmp}/vrc-e2e-screens}"
PW_IMAGE="mcr.microsoft.com/playwright:v1.66.1-noble"
API=vrc-e2e-api

cleanup() { docker logs "$API" > "$SCREENS_DIR/api.log" 2>&1 || true; docker rm -f "$API" >/dev/null 2>&1 || true; }
trap cleanup EXIT
cleanup
docker exec "$DB_CONTAINER" sh -c "dropdb -U $DB_USER --if-exists vrc_e2e && createdb -U $DB_USER vrc_e2e"
DB_PASSWORD="$(docker exec "$DB_CONTAINER" printenv POSTGRES_PASSWORD)"  # test database only

docker run -d --name "$API" --network "$NETWORK" \
  -v "$BACKEND_DIR:/app:ro" -w /app -e MEDIA_ROOT=/tmp/media -e PRIVATE_MEDIA_ROOT=/tmp/private_media \
  -e DEBUG=True -e E2E_FAKE_STRIPE=1 -e ALLOW_DEMO_SEED=yes -e DB_NAME=vrc_e2e -e DB_HOST="$DB_HOST" -e DB_PORT=5432 -e DB_USER="$DB_USER" -e DB_PASSWORD="$DB_PASSWORD" -e DB_CONN_MAX_AGE=0 -e THROTTLE_AUTH_REGISTER=30/min -e THROTTLE_ANON=100000/min -e THROTTLE_AUTH_LOGIN=60/min -e THROTTLE_AUTH_PASSWORD=100/hour -e THROTTLE_AUTH_EMAIL=100/hour -e THROTTLE_OFFERS=200/hour \
  -e CORS_ALLOWED_ORIGINS=http://localhost:3000 -e CELERY_TASK_ALWAYS_EAGER=True -e EXTRA_CARS="${EXTRA_CARS:-}" -e EXTRA_SALES="${EXTRA_SALES:-}" \
  -e CELERY_BROKER_URL=memory:// -e CELERY_RESULT_BACKEND=cache+memory:// \
  vrc-test:latest sh -c "python manage.py migrate --noinput >/dev/null && python manage.py seed_demo_data && ${EXTRA_CARS:+python manage.py seed_load_test --cars $EXTRA_CARS --sales ${EXTRA_SALES:-0} >/dev/null &&} python manage.py e2e_server 0.0.0.0:8000" >/dev/null

mkdir -p "$SCREENS_DIR"
docker run --rm --network "container:$API" --ipc=host \
  -v "$WEB_DIR:/src:ro" -v "$SCREENS_DIR:/screens" \
  -e NEXT_TELEMETRY_DISABLED=1 -e HUSKY=0 -e CI=1 -e PW_ARGS="${PW_ARGS:-}" -e PW_ALL_BROWSERS="${PW_ALL_BROWSERS:-}" \
  -e NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 -e NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_e2e_fake \
  "$PW_IMAGE" bash -c '
    set -e
    mkdir /app && cd /src && tar --exclude=./node_modules --exclude=./.next --exclude=./.git -cf - . 2>/dev/null | tar -xf - -C /app
    cd /app && npm ci --no-audit --no-fund >/dev/null 2>&1
    npm run build >/tmp/build.log 2>&1 || npm run build >/tmp/build.log 2>&1 || { tail -40 /tmp/build.log; exit 1; }  # retry: Google Fonts fetch can time out
    (npx next start -p 3000 >/tmp/web.log 2>&1 &)
    for i in $(seq 1 60); do curl -sf http://localhost:8000/health/live/ >/dev/null && curl -sf http://localhost:3000/ >/dev/null && break; sleep 2; done
    status=0; npx playwright test $PW_ARGS || status=$?
    cp -r e2e-screens/. /screens/ 2>/dev/null || true
    exit $status'
