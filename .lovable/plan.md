# Premium Customer Portal Upgrade

Turn `/portal` into a luxury concierge experience using the existing Navy / Emerald / Champagne Gold / Off‑White palette, Playfair + Inter typography, glassmorphism, soft shadows, and animated counters. Delivered in 4 phases so each ships working, reviewable value.

## Phase 1 — Dashboard redesign (frontend only, no DB)

Rebuild `PortalDashboard.tsx`:

- **Premium welcome card** — time-based greeting (Good Morning/Afternoon/Evening + emoji), first name, tagline "Welcome to your Premium Cleaning Concierge", subtext. Glassmorphism, gold blur orbs, subtle motion.
- **Quick Actions row** — 6 pill cards with icons + hover lift: Book a Service, Book Again (last service), Download Last Invoice, WhatsApp Support, Leave a Review, Redeem Rewards.
- **Membership card** — current tier, benefits chips, loyalty points, progress bar to next tier, "Spend KES X more…" line, View Benefits button linking to `/portal/rewards`.
- **Customer Summary** — 6 animated stat tiles (Total Bookings, Lifetime Spend, Loyalty Points, Referrals, Money Saved, Reviews) with count-up animation via `framer-motion`.
- **Upcoming Bookings** — richer card: service, property, date/time, technician, status pill, buttons View / Reschedule / Book Again.
- **Profile Completion** — % ring + missing-fields checklist + "Complete profile to earn 200 points" CTA.
- **Service Timeline** — vertical timeline of key lifecycle events (account created, first booking, last cleaning, last review, last reward).
- **Reminders strip** — auto-generated suggestions from asset dates + last completed bookings.

Skeleton loaders, responsive, no graphs.

## Phase 2 — Properties, Assets & Service History

New tables + pages behind auth (RLS scoped to `auth.uid()`):

- `properties` — name, type, county, estate, bedrooms, notes.
- `assets` — property_id, category (Living Room / Bedroom / Vehicle / …), name, size, material, purchase_date, last_cleaned_at, next_recommended_at.
- `asset_service_history` — asset_id, booking_id, cleaned_on, notes.

Pages:

- `/portal/properties` — grid + add/edit modal.
- `/portal/assets` — grouped by category, per-asset card shows next due date and one-click Book Again.
- Booking page property selector added (dropdown of saved properties).

## Phase 3 — Subscriptions, Family, Rewards Wallet, Notifications

- `subscriptions` — plan, status, next_visit, included_services, price. Page `/portal/subscription` with pause/upgrade.
- `family_members` — email, role (Owner/Spouse/House Manager/Office Admin/Caretaker), permissions JSONB. Page `/portal/family`.
- `rewards_wallet` view aggregating coupons, vouchers, referral rewards, free detergent, gift cards, loyalty points. Rebuild `/portal/rewards` as wallet.
- `notifications` — type, title, body, read_at, link. Page `/portal/notifications` with bell in header + unread badge.

## Phase 4 — Home Health Score & Smart Reminders

- `home_health` derived score (0–100) per user from asset next_recommended dates + booking recency, with recommendation list.
- Card on dashboard: score + label (Excellent / Good / Needs Attention) + top 3 recommendations, each linking to pre-filled booking.
- Smart reminder generator (client-side computed from assets + bookings) surfaces on dashboard and notifications.

## Technical details

- All new tables in `public` with `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated`, `GRANT ALL ... TO service_role`, RLS `USING (auth.uid() = user_id)`.
- `updated_at` trigger via existing `public.update_updated_at_column`.
- Reuse `Button`, `Card`, tokens from `index.css`; no hardcoded colors.
- `framer-motion` already installed — use for count-up and card entry.
- Nav in `PortalLayout.tsx` extended with Properties, Assets, Subscription, Family, Notifications.

Start with Phase 1 (pure frontend, immediate visible upgrade). Confirm to proceed, or tell me to jump to a specific phase.
