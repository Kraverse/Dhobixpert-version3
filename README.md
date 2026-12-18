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

## Firestore security

- Firestore is accessed only by trusted Next.js server routes using the Firebase Admin SDK.
- Booking creation goes through `POST /api/bookings`, which calculates prices from the server-side service catalogue.
- Tracking, customer profile operations, and admin order/payment operations also run server-side.
- `firestore.rules` denies all browser/client reads and writes. The Firebase Admin SDK bypasses these rules.
- Publish `firestore.rules` in Firebase Console → Firestore Database → Rules. A GitHub change does **not** publish rules to Firebase automatically.
- Vercel Preview currently shares the production Firebase project ID. The application guard blocks Preview server access to that production project. Configure a separate non-production Firebase project and matching Admin service account before testing Firestore-backed Preview flows. Never remove the guard to make Preview work.

Keep the server-side Firebase project ID and Admin service-account environment variables until Firestore is migrated away from Firebase. Do not expose the service-account JSON to browser code.

## Checks

```bash
npm run typecheck
npm test
npm run build
```
