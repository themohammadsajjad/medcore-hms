# Frontend deployment and release checks

This release is a fictional browser-local demonstration, not a live clinical system. Never enter real patient records, payment credentials or production secrets. The PRD specifies Node 20 and pnpm 9; Node 20 is now end-of-life. The compatibility container is for the academic demo only. A supported runtime and backend security review are required before production use.

## Docker (repository root)

Start Docker Desktop. Stop any local development server on port 3000 first.

```sh
docker compose config
docker compose up --build -d
docker compose ps
curl -f http://127.0.0.1:3000/ -o /dev/null
curl -f http://127.0.0.1:3000/login -o /dev/null
```

Open http://localhost:3000 and test a fictional role. Stop with `docker compose down`.
The image keeps the installed workspace dependencies to avoid broken pnpm links; it is not a minimized production image. This Compose file covers the assigned frontend only; the backend team's database, Redis, API, Nginx and full-stack production Compose are separate deliverables.

## GitHub CI

The existing frontend CI remains intact. The additional Frontend release checks workflow enforces the configured Jest coverage thresholds, publishes the HTML coverage artifact and runs a Docker HTTP smoke check. It contains no deployment secrets. Review the exact head commit and both workflows on the pull request before merge. In repository Settings > Rules > Rulesets (or Branches), require a pull request and the successful checks for main. Use the actual status check names shown by GitHub. Do not bypass checks or claim branch protection without verifying it.

## Vercel compatibility

Vercel disabled ordinary Node 20 builds and functions on 1 October 2026. See https://vercel.com/changelog/node-js-20-is-being-deprecated. Do not silently change the PRD runtime. Obtain mentor approval to use a maintained Node version for standard Next.js deployment, or use the Vercel Container runtime (beta, plan/usage subject to account eligibility) for this isolated fictional demo. Vercel detects a root Dockerfile.vercel for container deployment; see https://vercel.com/changelog/deploy-a-container-from-a-plain-dockerfile.

If the container approach is approved and available, copy the tested Dockerfile to Dockerfile.vercel, commit it via the pull request, and import the repository at the root (not frontend) so the workspace lockfile and shared package are available. Select the container framework if needed. Keep only fictional demo mode; the Dockerfile sets public demo build variables, leaves API and Sentry unset, and respects PORT. Check the account's charges/limits before deploying. Do not publish production credentials. Verify the preview URL, all nine sign-ins and a representative end-to-end demo before promoting a tested release. Record the exact deployment URL, commit and deployment status after verification.

## Release evidence

Main baseline `440904b`: GitHub frontend CI and release checks passed; Vercel production deployment was Ready at https://medcore-hms-livid.vercel.app. Root engine declaration allows 20.x or 26.x for Vercel compatibility, while the Docker runtime, CI and local `.nvmrc` retain Node 20. Step 40A.4 feature branch local regression: 210 passed (130 Jest, 7 Vitest, 73 Chromium). Scoped coverage: statements 90.09%, branches 82.22%, functions 89.45%, lines 92.54%. Release checks for feature commit `5501daf` passed. Final head CI, redeployment, live acceptance, cross-browser checks and branch protection still need verification.
