# Intelligent Booking System

This is a large multi-module build. I'll deliver it in 4 phases so each ships working end-to-end and you can review before continuing.

## Phase 1 — Foundation (DB + Property/Asset library)
Backend groundwork the wizard depends on.

- New tables (RLS scoped to `auth.uid()`):
  - `properties` — name, type (Home/Office/Airbnb/Commercial/Vehicle), county, estate, address, maps_url, bedrooms, floors, parking_notes, gate_notes, notes
  - `assets` — property_id, room/category, name, size, material, last_cleaned_at, next_recommended_at
  - `asset_service_history` — asset_id, booking_id, cleaned_on
  - `booking_drafts` — user_id, step, payload JSONB (save & continue)
- Extend `bookings`: `property_id`, `asset_ids` (uuid[]), `services` (jsonb), `subtotal`, `discount`, `transport`, `total`, `payment_method`, `estimated_duration_minutes`, `tracker_stage`
- Portal pages `/portal/properties` and `/portal/assets` with add/edit/delete
- Auto-log asset history when a booking completes

## Phase 2 — Wizard (steps 1–6)
Guided step-by-step booking flow replacing current `Booking.tsx`.

- Animated progress indicator (framer-motion), save-draft + resume, works for guests + logged-in users
- Step 1: pick saved property / add new (inline form)
- Step 2: multi-select service cards with icons + starting prices
- Step 3: asset checklist grouped by room, with "add asset" inline
- Step 4: AI-style recommendations (rule-based: stale assets, bundle discounts)
- Step 5: live price calculator sidebar (sticky on desktop, bottom sheet on mobile) — service lines, transport, membership %, promo, total
- Step 6: date + time slot picker (Morning/Afternoon/Evening/Emergency) with disabled unavailable slots

## Phase 3 — Confirmation, tracker, book again
- Step 7: technician assignment card (photo, rating, jobs, ETA) or "assigning shortly" state
- Step 8: payment method chooser (Pay After Service / M-Pesa / Card / Bank / Corporate) with instructions
- Step 9: confirmation screen — booking #, PDF download, WhatsApp share, email, "Book another"
- Live booking tracker component (Received → Confirmed → Assigned → Travelling → Arrived → In Progress → QC → Completed → Review) with timestamps, embedded in portal booking detail
- "Book Again" preloads property/assets/services into wizard
- Portal `PortalBookings` tabs: Upcoming / Past / Cancelled / Completed with detail drawer

## Phase 4 — Admin + integrations
- Admin bookings upgraded: calendar view, filters (status/county/technician/service/customer/date), reschedule, lock, discount approval, job card generation
- Auto integrations on status change: quotation on Approved, invoice on Completed, receipt on Paid, loyalty points, timeline updates, notifications
- Analytics counters (no graphs, per your rule)

## Technical notes
- All new tables in `public` with GRANTs to `authenticated` + `service_role`, RLS `USING (auth.uid() = user_id)`, `updated_at` trigger
- Wizard state in a `useBookingWizard` context; draft persisted to `booking_drafts` (debounced) for logged-in users, localStorage for guests
- Reuse existing design tokens (navy/emerald/gold/off-white), Playfair + Inter, glassmorphism cards, no hardcoded colors
- Pricing engine in `src/lib/pricing.ts` — pure function, unit-testable
- PDF generation via existing document pipeline; WhatsApp via existing `lib/whatsapp.ts`

Reply **"Phase 1"** to start with the database + property/asset library, or tell me to reorder / trim scope.