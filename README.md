# DhobiXpert, version 3

Website for DhobiXpert, a family-run laundry and dry cleaning service with doorstep
pickup and delivery in Ambernath (East), Maharashtra.

Built with Next.js, React and TypeScript.

## Run it on your computer

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev        # open http://localhost:3000
```

Other commands:

```bash
npm run build      # production build
npm run typecheck  # check the code
npm run preview    # one HTML file in dist/ that opens by double-clicking
```

Optional settings go in a `.env.local` file (never commit it). See `.env.example`:

- `GROQ_API_KEY`: turns on AI answers in the "Ask DhobiXpert" chat. Without it, the chat
  uses the built-in answers.
- `NEXT_PUBLIC_FIREBASE_*`: Google sign-in settings (Firebase Authentication, Google only).
- `FIREBASE_SERVICE_ACCOUNT_JSON`: server key for sessions, customer profiles, and tracking.

## Accounts and admin area

- Customers sign in at `/login` with Google. The first login creates a profile in the
  Firestore `customers` collection. The session is an HttpOnly cookie (`dx_session`)
  that lasts 5 days and survives a refresh. Log out clears it.
- Admins sign in at `/admin/login`. Only the verified account on the allowlist in
  `lib/auth-policy.ts` may enter `/admin`. The check runs on the server for every page
  and every admin API (`/api/admin/*`). Admin sessions last 12 hours.
- Client-side code never decides admin access. Session routes refuse cross-site
  requests (Origin check).
- Tests: `npm test`. `npm run check` runs typecheck and tests.

## Plan

| Phase | What                                                            | Status |
| ----- | --------------------------------------------------------------- | ------ |
| 1     | Front page, matching prototype v4                               | Done   |
| 2     | Booking a pickup: services, pickup day, details, review         | Done   |
| 3     | Confirmation, order tracking page, log in screens               | Done (log in not connected) |
| 3b    | "Ask DhobiXpert" AI chat on the front page                      | Done (needs Groq key) |
| 4     | Database (Firebase Firestore): save bookings, tracking, prices | In progress: saving tested; tracking built, needs service account key |
| 3c    | Payment screen (not started)                                    |        |
| 5     | Admin dashboard                                                 |        |
| 6     | Deploy to Vercel and go live: payments, privacy policy, terms   |        |

## Where things are

| Folder / file       | What is in it                                    |
| ------------------- | ------------------------------------------------ |
| `lib/site.ts`       | Phone, WhatsApp, email, area, pickup times       |
| `lib/services.ts`   | Services and prices                              |
| `components/home/`  | Sections of the front page                       |
| `components/site/`  | Contact bar, header, footer, mobile buttons      |
| `app/`              | Pages and styles (`app/globals.css`)             |
| `app/book/`         | Book a pickup page (hosts the booking flow)      |
| `components/booking/` | Booking steps: services, pickup day, details, review |
| `lib/schedule.ts`   | Pickup days (closed weekday, days offered)       |
| `lib/details.ts`    | Customer details, mobile and PIN validation      |
| `lib/booking.ts`    | WhatsApp booking message                         |

## Current limits

- Bookings are saved to Firestore before WhatsApp opens. If the save fails, the customer
  sees an error, nothing is sent, and WhatsApp does not open. This needs the Firebase
  settings (see `.env.example`) and Firestore set up with `firestore.rules` published.
  Until then, every booking shows the error.
- A save that times out may still reach Firestore later, so the team should check the
  `bookings` collection for a booking the customer says failed.
- Pickup days skip Sundays (`CLOSED_WEEKDAY` in `lib/schedule.ts`). This still needs
  confirming with the business.
- Pickup is one time window (`SITE.pickupWindow` in `lib/site.ts`).
- Customer details are kept only while the page is open. A refresh clears them.
- Track order shows the real status only when `FIREBASE_SERVICE_ACCOUNT_JSON` is set
  (see `.env.example`). Until then it says tracking is not connected. The server route
  `app/api/track` returns only reference, status, pickup day and time, items and total.
  Phone and address are never returned.
- Log in is a placeholder until Firebase sign-in is set up.
- The chosen services are remembered only in the visitor's browser.
- Mobile numbers are Indian only: a fixed +91 followed by 10 digits.
- Service photos load from pexels.com. Replace them with your own photos before launch.
- Search engines are told not to index the site until it is live.

## Known issues and lessons (read before changing anything)

These came up in review of the Phase 2 and 3 work. Do not repeat them.

**Class names must be unique across the site.** The front page "How it works" section
uses the class `steps` with large numbered circles. The booking step bar used the same
class, so each booking step showed two numbers. The booking bar is now `booking-steps`.
Before adding a class, search for it: `grep -rn "\.classname" app components`.

**The single-file preview (`npm run preview`) has three rules:**
1. It must bundle CSS imports. Give esbuild an `outdir` and `loader: { ".css": "css" }`.
2. Every `process.env.NEXT_PUBLIC_*` value used in browser code must be defined in
   `scripts/build-preview.mjs`, or the page fails with "process is not defined".
3. Check it opens: load `#/book`, `#/track` and `#/login` and look for page errors.

**Test the real flow, not only the build.** `npm run build` and `npm run typecheck`
passed while the preview was broken and the step bar was wrong. Open the pages in a
browser at desktop and phone width and look at them.

**Radio buttons can be hidden.** In the pickup day step the radio input is visually
hidden and its card is the visible target. Tests and users must click the card (the
`label`), not the input.

**Do not show things that are not saved as if they were.** The booking reference is made
in the browser and is not stored, so Track order cannot find it. Until Phase 4 is done,
the tracking page says it cannot look up bookings. Keep that message.

**Keep prices in one place.** Prices come from `lib/services.ts`. The chat answers
(`lib/assistant.ts`) and the booking flow read the same list. Do not type a price into a
component.

**Git push needs GitHub reconnected.** If `git push` returns 403 with "GitHub
authentication required", the GitHub connection for the session has expired. Reconnect
it at claude.ai connectors and push again. Commits made while disconnected stay local
until then.

**Keep secrets out of chat and git.** The Groq key was pasted in chat once. Rotate any
key that has been shared in chat, and add real keys only in Vercel environment settings
or in `.env.local`.
