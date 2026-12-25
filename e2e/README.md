# Browser end-to-end tests

Playwright drives the production web build against the real API, started with
`python manage.py e2e_server` (dev only: Stripe is replaced by an in-memory fake, so no
keys are used and nothing is charged) and seeded with `seed_demo_data` (two 1977 cars,
a Canadian car, two cars for sale). Stripe.js is mocked in the browser.

- `journeys.spec.ts`: rent a 1977 car end to end (dates, price, book, pay, confirmed);
  make an offer and see it as the seller; admin queues. Desktop only.
- `screens.spec.ts`: the main public, member and admin screens at desktop (1280x800)
  and phone (390x844) size; fails on error states. Screenshots go to `e2e-screens/`.

Run everything in Docker: `e2e/run-docker.sh` (see the variables at the top). Screenshots
contain demo data only, and still stay out of git (`.gitignore`).

## Account journeys

`account.spec.ts` covers forgot/reset (invalid link), verify-email (invalid token), the verify banner and
the "verify to continue" dialog, change password, download my data, notification toggles, account
deletion, distance search and the staging banner. Reset and verify links are emailed, so only their
invalid-link paths are tested. Demo users are verified; new sign-ups are not. Forgot, reset and resend are
rate limited (5 per hour), so keep those calls few. `PW_ARGS="--project=desktop e2e/account.spec.ts"`
narrows a Docker run.

## Playwright in CI (one-time setup)

The `e2e` job in `.github/workflows/ci.yml` checks out `VRC-Rides/vrc-backend` over SSH and runs these
tests against it. Until the secret exists the job prints a warning, skips every step and stays green.

1. Enable deploy keys for the VRC-Rides organization (org settings, Repository, Deploy keys).
2. `ssh-keygen -t ed25519 -N "" -C vrc-web-ci -f vrc-backend-deploy` (never commit it).
3. vrc-backend, Settings, Deploy keys: add `vrc-backend-deploy.pub`, leave "Allow write access" off.
4. vrc-web, Settings, Secrets and variables, Actions: new secret `BACKEND_DEPLOY_KEY` with the private key.
5. Delete the local key files. The job uses the backend branch with the same name, else `main`.
