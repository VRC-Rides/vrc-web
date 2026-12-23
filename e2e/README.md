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
