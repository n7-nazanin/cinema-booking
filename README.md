# تماشاخانه‌ی مخمل (cinema-hero-stage)

Persian, right-to-left cinema booking demo in a warm burgundy and gold theme. Open `index.html` in a browser; no server, build or internet needed.

- **Hero stage:** curtains, reels, projector beam and a screen that books the spotlighted film. Motion can be paused and respects reduced-motion.
- **Booking:** showtime picker, per-showtime seat map, switchable tariff with live total, 5-minute seat hold, simulated payment, ticket code.
- **Admin:** add films and showtimes, remove unsold showtimes, sales summary, reset.

| File | Responsibility |
|---|---|
| `js/pricing-strategies.js` | Strategies: regular, student (30% off), half-price Tuesday; VIP surcharge wraps any of them |
| `js/booking-service.js` | Seat state keyed by `showtimeId\|seatId`, holds, bookings, persistence |
| `js/app.js` | Rendering, routing, events |
| `styles/` | `main.css` app, `stage.css` hero, `font.css` Vazirmatn (OFL) |

Front-end demo only: data is in `localStorage`, admin has no login, and a real system needs a server that enforces one booking per seat and showtime. Films are fictional.
