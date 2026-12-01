# Sprint 02: Supabase Auth and data setup

## Configuration

1. Create a Supabase project and open **Project Settings → API**.
2. Copy the project URL and **anon/public** key into a local `.env` file at the repository root. Use `.env.example` as the template.
3. Never put a `service_role` key in the app, a `EXPO_PUBLIC_` variable, or source control. The anon key is public by design; database access must be restricted by RLS.
4. In the Supabase SQL Editor, review and run `supabase/schema.sql`, then review and run `supabase/policies.sql`. These files have not been run against a project by this app workflow.
5. In **Authentication → Providers → Email**, choose whether email confirmation is required. With confirmation enabled, users must confirm before signing in. Registration always returns to login.
6. Restart Expo after changing `.env` with `npx expo start --clear`.

Password recovery currently sends Supabase's standard recovery email. Configure the email template and an app deep-link/redirect allowlist before relying on a password-reset link inside the app; the redirect flow is not yet implemented.

## Data and authorization

Email and credentials stay in Supabase Auth. The app reads only the signed-in user's minimal ID/email into context. The profile screen reads and updates the authenticated user's profile through `profileService`; profile skills use the same user ID and RLS policies. `swaps` and `ratings` have schema and policies but the current Discover/Swaps prototype still uses in-memory demo data and is not connected to those tables.

## Manual security acceptance checklist

Run on a development build or Expo Go with the SQL applied and `.env` configured. Fill **Actual result** and **Pass/Fail** with observed results; do not write tokens, passwords, or private profile data into logs or screenshots.

| # | Scenario | Expected result | Actual result | Pass/Fail |
|---|---|---|---|---|
| a | Register with valid email/password | Account is created; app stays signed out and returns to login; confirmation guidance matches Supabase setting |  |  |
| b | Register with malformed email | Inline validation; no auth request |  |  |
| c | Register with weak/common password | Inline validation; no auth request |  |  |
| d | Register with mismatched confirmation | Inline validation; no auth request |  |  |
| e | Login with valid credentials | Authenticated tabs open |  |  |
| f | Login with invalid email/password | Same generic “Email atau kata sandi salah.” message |  |  |
| g | Repeat login until rate limited | Friendly retry message; no raw backend details |  |  |
| h | Request password reset | Neutral confirmation message; no account-existence disclosure |  |  |
| i | Force-close and reopen after login | Session is restored and tabs open |  |  |
| j | Inspect storage | AsyncStorage contains only encrypted session; encryption key is in SecureStore |  |  |
| k | Log out, then inspect storage | Returns to login; encrypted session and key are removed |  |  |
| l | Reopen after logout | Login screen appears; private profile is not shown |  |  |
| m | Attempt unauthenticated profile query | Denied by RLS |  |  |
| n | Attempt reading/updating another user's profile or skills | RLS denies private reads/writes; discoverable profile reads only expose profile fields, never auth email |  |  |
| o | Change email/password in app client payload | RLS and Supabase Auth remain the source of truth; app cannot elevate privileges |  |  |
| p | Check repository and app config for secrets | No real URL/key credentials beyond the intentionally public anon key; no service-role key |  |  |

## Known boundaries

- `profileService` is wired to RLS-protected profile rows. Discover, swaps, and ratings remain prototype/in-memory behavior until their UI flows are explicitly connected.
- No Supabase project credentials were available to run the SQL, email confirmation, or live RLS checks as part of implementation.
- The recovery email request is wired, but reset deep-link handling is pending.
- Encryption protects the persisted session at rest on normal devices; a compromised/rooted device remains outside the app's security boundary.
