# ADR 0003: Review trust rules (Phase 1)

**Status:** accepted

- Only signed-in users can review; one review per user per agency (DB unique constraint).
- A review needs an uploaded proof of travel and starts as `PENDING`. Only `APPROVED` reviews are public and count toward `ratingAvg`.
- Agency owners cannot review their own agency.
- Agencies must be `VERIFIED` (admin checked the license) before they appear publicly or publish packages.
- Complaints: one active complaint per user per agency.
- Paid features must never change ratings or the "best match" order.
