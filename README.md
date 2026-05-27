# AestheticCare — Recall Management System

A local-first web app for aesthetic/medical clinics to track treatments and remind staff to follow up with patients who need recalls.

## Quick Start

Double-click **`start.bat`** — it opens both servers and launches the browser.

Or manually:
```
# Terminal 1 — API server (port 3001)
cd server && npx tsx src/index.ts

# Terminal 2 — Web app (port 5173)
cd client && npm run dev
```

Then open: **http://localhost:5173**

## Login Credentials

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | Admin |
| `dr.sarah` | `doctor123` | Doctor |
| `reception` | `recept123` | Secretary |

## Features

- **Recall Dashboard** — Overdue / Today / This Week buckets with one-click status updates
- **Recall Suppression** — Patients with a future appointment are automatically hidden from the recall list
- **Patient Management** — Full patient profiles with treatment timeline
- **Treatment Entry** — Recall interval auto-computed from treatment type, with doctor override
- **Appointment Calendar** — Week/month view with click-to-book
- **No-Show Tracking** — Mark appointments as No Show with history
- **Admin Panel** — Manage treatment types and users (Admin role only)

## Recall Logic

1. Doctor saves a treatment → system auto-creates a Recall with `dueDate = treatmentDate + recallMonths`
2. Each day, the dashboard shows recalls where `dueDate ≤ today`
3. **Suppression rule**: If the patient already has a future `SCHEDULED` or `RESCHEDULED` appointment → recall is hidden
4. Cancelling that appointment → recall immediately reappears
5. Secretary updates recall status: Contacted / Scheduled / Ignored / Cancelled

## Resetting the Database

```
cd server
npx prisma migrate reset --force
```

This re-runs all migrations and re-seeds with demo data.
