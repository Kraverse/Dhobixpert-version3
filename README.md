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
| 2     | Booking a pickup: services, pickup day, details, review         | Next   |
| 3     | Payment screen, confirmation, order tracking, log in            |        |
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

## Current limits

- Bookings are not taken on the website yet. The Book pickup page sends the customer to
  WhatsApp or phone, with their selected services typed into the message.
- Track order and Log in are placeholders.
- The chosen services are remembered only in the visitor's browser.
- Service photos load from pexels.com. Replace them with your own photos before launch.
- Search engines are told not to index the site until it is live.
