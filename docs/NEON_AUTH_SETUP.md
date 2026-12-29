# DanooB Admin Authentication

## Development environment

Managed Better Auth is enabled only on the Neon development branch:

- Project: `NeonDanooB-project`
- Branch: `danoob-foundation-dev`
- Auth provider: Managed Better Auth
- Application label: DanooB
- Sign-in: email and password
- Email verification: required (OTP)
- Public sign-up: disabled
- Password reset: enabled in the application UI
- Password reset revokes existing sessions

Do not point the Production deployment at this development Auth URL.

## Environment variables

Set these in the frontend hosting provider for the development/preview environment:

- `NEON_AUTH_BASE_URL`: the development branch Auth URL from Neon.
- `NEON_AUTH_COOKIE_SECRET`: generate a unique secret with `openssl rand -base64 32`. Never commit it or reuse the CI-only value.
- `NEXT_PUBLIC_APP_URL`: the preview/development application origin.

Add each deployed app origin to the matching Neon Auth branch's trusted domains. Localhost is enabled for local development.

## Initial administrator provisioning

Public account creation is deliberately disabled. This is an admin control panel, not an open registration portal.

1. Create the initial operator account in the Neon Auth development branch.
2. Assign the Neon Auth role `admin` to that account.
3. Trigger the account's password setup/reset email.
4. The operator verifies the email and signs in.
5. The application checks the role on the server before rendering the dashboard or accepting admin API requests.

Accounts without the `admin` role are denied dashboard access. Do not grant this role to students or ordinary end users.

## Production cutover

Production Auth has not been provisioned or changed. Before launch:

1. Enable Managed Better Auth on the Production branch after reviewing the development implementation.
2. Configure production trusted origins and custom SMTP sender/domain.
3. Set a unique production cookie secret in the hosting provider.
4. Provision and verify the production administrator separately.
5. Run the sign-in, password reset, email verification, unauthorized-route, and role-denial tests.


## CI

The `DanooB frontend validation` GitHub Actions workflow installs dependencies, synchronizes `bun.lock`, runs TypeScript checks, and runs the production build on pushes to `danoob-foundation`. Its cookie secret is build-only and must never be reused in a deployed environment.
