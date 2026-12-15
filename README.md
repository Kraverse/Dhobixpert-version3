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

## Plan

| Phase | What                                                            | Status |
| ----- | --------------------------------------------------------------- | ------ |
| 1     | Front page, matching prototype v4                               | Done   |
| 2     | Booking a pickup: services, pickup day, details, review         | Done   |
| 3     | Payment screen, confirmation, order tracking, log in            | Next   |
| 4     | Database: save bookings, prices and pickup days                 |        |
| 5     | Admin dashboard                                                 |        |
| 6     | Deploy and go live: payments, privacy policy, terms             |        |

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

- Bookings are not saved on the website yet. The booking flow ends by opening WhatsApp
  with the full booking typed in, and the team confirms it there.
- Pickup days skip Sundays (`CLOSED_WEEKDAY` in `lib/schedule.ts`). This still needs
  confirming with the business.
- Pickup is one time window (`SITE.pickupWindow` in `lib/site.ts`).
- Customer details are kept only while the page is open. A refresh clears them.
- Track order and Log in are placeholders.
- The chosen services are remembered only in the visitor's browser.
- Mobile numbers are Indian only: a fixed +91 followed by 10 digits.
- Service photos load from pexels.com. Replace them with your own photos before launch.
- Search engines are told not to index the site until it is live.
