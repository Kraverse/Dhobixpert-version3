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

In Supabase Auth, enable Google and add these exact entries to **Redirect URLs** (no query strings):
- `https://dhobixpert.com/auth/callback`
- `https://*-kk1dgca-5078s-projects.vercel.app/auth/callback` (every Preview deployment of this project)

The login route sends `redirect_to` as the current deployment's own `/auth/callback`. Supabase only accepts values that match this list. A value that does not match falls back to the Site URL (production), which causes logins started on Preview to land on `dhobixpert.com/?code=…`. The portal (customer or admin) is stored in the `dx_sb_portal` cookie, not in the callback URL.

In Google Cloud, the authorized redirect URI must be the Supabase project's Google callback URL shown on the Supabase Google provider page.

Environment: the Supabase publishable key may be set as `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the name used on Vercel).

## Firebase scope

Firebase Authentication is no longer used. Firebase remains in place for Cloud Firestore booking writes and order tracking. Keep the Firebase web configuration and service-account environment variables until those Firestore features are migrated separately.

## Checks

```bash
npm run typecheck
npm test
npm run build
```
