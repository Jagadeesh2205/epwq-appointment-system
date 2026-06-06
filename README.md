# EPWQ Appointment Reminder System

Appointment booking with automatic SMS confirmation and 1-hour reminders for El Paso Water Quality LLC / Better Call Centers.

## Stack
- **Frontend**: Plain HTML, CSS, Vanilla JS
- **Backend**: Node.js + Express
- **Database**: Supabase (PostgreSQL)
- **Messaging**: Twilio SMS

## Setup

1. Clone the repo
2. `cd backend && npm install`
3. Copy `.env.example` → `.env` and fill in credentials
4. Run the Supabase SQL (see Database section below)
5. `npm run dev` to start the backend
6. Open `frontend/index.html` in a browser (or serve with Live Server)

## Database

Run this SQL in your Supabase Dashboard → SQL Editor:

```sql
-- Create the appointments table
CREATE TABLE appointments (
  id                UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name     TEXT        NOT NULL,
  phone_number      TEXT        NOT NULL,
  appointment_time  TIMESTAMPTZ NOT NULL,
  status            TEXT        DEFAULT 'scheduled',
  confirmation_sent BOOLEAN     DEFAULT FALSE,
  reminder_sent     BOOLEAN     DEFAULT FALSE,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security but allow service role full access
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Policy: service role can do everything (backend uses service role key)
CREATE POLICY "Service role full access"
  ON appointments
  FOR ALL
  USING (true)
  WITH CHECK (true);
```

After running, go to **Settings → API** and copy:
- `Project URL` → `SUPABASE_URL`
- `service_role` key (under Project API Keys) → `SUPABASE_SERVICE_ROLE_KEY`

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token |
| `TWILIO_FROM_NUMBER` | Your Twilio phone number (E.164) |
| `PORT` | Server port (default: 3001) |
| `FRONTEND_ORIGIN` | Frontend URL for CORS |

## Data Flow

```
Form submit → POST /api/appointments → Save to Supabase → Send Twilio SMS → Return response → Dashboard refresh
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `GET` | `/api/appointments` | List all appointments |
| `POST` | `/api/appointments` | Create appointment + send SMS |
| `DELETE` | `/api/appointments/:id` | Delete appointment |

## Reminder Logic (Bonus)

A `node-cron` job runs every 5 minutes. It queries Supabase for appointments within
the next 60 minutes where `reminder_sent = false`, sends an SMS for each, then
marks `reminder_sent = true` to prevent duplicates.

## Deployment

1. Push to GitHub
2. Import into Vercel
3. Add all env vars in Vercel Dashboard → Project → Settings → Environment Variables
4. Update `FRONTEND_ORIGIN` to your Vercel frontend URL
5. Update `API_BASE` in `frontend/app.js` to your Vercel backend URL

## How to Test / Verify (Live App)

To test the live application and receive WhatsApp messages via the Twilio Sandbox:

1. **Opt-in to the Sandbox:**
   Send a WhatsApp message from your phone to **`+1 415 523 8886`** with the exact code:
   ```
   join basic-vegetable
   ```
   *You should receive a reply confirming you are connected to the sandbox.*

2. **Book an Appointment:**
   Go to the live website: [https://epwq-appointment-system.vercel.app](https://epwq-appointment-system.vercel.app)
   Fill out the form using the **same phone number** you used to join the sandbox (use E.164 format, e.g., `+91...` or `+1...`).

3. **Verification:**
   As soon as you click **"Schedule & Send Confirmation"**, you will instantly receive a WhatsApp confirmation message to your registered number. Furthermore, if you scheduled the appointment to be within the next hour, a reminder message will be sent.

## License

Proprietary — El Paso Water Quality LLC
