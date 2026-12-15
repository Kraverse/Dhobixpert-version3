# DhobiXpert, version 3

Website for DhobiXpert, a family-run laundry and dry cleaning service with doorstep pickup and delivery in Ambernath (East), Maharashtra.

Built with Next.js, React and TypeScript.

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Set local environment values in `.env.local` (never commit it). See `.env.example`.

## Authentication

- Google sign-in is handled by **Supabase Auth** in project `dhobyexpert`.
- The Next.js PKCE callback exchanges the authorization code server-side.
- Access and refresh tokens are stored in HttpOnly, Secure-in-production, SameSite=Lax cookies.
- `proxy.ts` refreshes access tokens before expiry.
- Only the verified Google account in `lib/auth-policy.ts` may enter the admin portal. Admin checks run server-side on every admin page and API.
- Supabase's existing `auth_user_profile_after_insert` trigger creates the corresponding `public.profiles` row. Existing schema and data are not modified by this branch.

In Supabase Auth, enable Google and add `https://dhobixpert.com/auth/callback` (plus the Vercel Preview callback URL) to the redirect allow list. In Google Cloud, the authorized redirect URI must be the Supabase project's Google callback URL shown on the Supabase Google provider page.

## Firebase scope

Firebase Authentication is no longer used. Firebase remains in place for Cloud Firestore booking writes and order tracking. Keep the Firebase web configuration and service-account environment variables until those Firestore features are migrated separately.

## Checks

```bash
npm run typecheck
npm test
npm run build
```
