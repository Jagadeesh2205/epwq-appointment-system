# EPWQ Appointment Management System — Project Documentation

**Project Title:** El Paso Water Quality (EPWQ) — Appointment Management System  
**Version:** 1.0.0  
**Date:** June 6, 2026  
**Live URL:** [https://epwq-appointment-system.vercel.app](https://epwq-appointment-system.vercel.app)  
**Repository:** `epwq-appointment-system`

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Proposed Solution](#3-proposed-solution)
4. [System Architecture](#4-system-architecture)
5. [Technical Design](#5-technical-design)
6. [Features & Functionalities](#6-features--functionalities)
7. [Tools, Libraries & Services Used](#7-tools-libraries--services-used)
8. [Database Schema](#8-database-schema)
9. [Procedural Working Flow](#9-procedural-working-flow)
10. [Problems Tackled & Optimizations](#10-problems-tackled--optimizations)
11. [Project File Structure](#11-project-file-structure)
12. [Deployment Architecture](#12-deployment-architecture)
13. [Security Measures](#13-security-measures)
14. [Outcome & Results](#14-outcome--results)
15. [Future Enhancements](#15-future-enhancements)

---

## 1. Project Overview

The **EPWQ Appointment Management System** is a full-stack web application designed to manage customer appointments for El Paso Water Quality LLC — Better Call Centers. The system allows operators to schedule water quality inspection appointments, automatically send WhatsApp confirmation messages to customers, and trigger automated reminders one hour before each appointment.

The application is deployed as a **live production system** on Vercel and uses Supabase (PostgreSQL) for persistent data storage and Twilio for WhatsApp messaging.

---

## 2. Problem Statement

El Paso Water Quality faced the following operational challenges:

| # | Problem | Impact |
|---|---------|--------|
| 1 | **Manual appointment scheduling** — Appointments were tracked using spreadsheets or paper-based systems | Error-prone, no centralized tracking |
| 2 | **No automated customer confirmation** — Staff had to manually call/message customers to confirm appointments | Time-consuming, human error in communication |
| 3 | **Missed appointments (No-shows)** — Customers forgot their scheduled appointments without any reminder system | Revenue loss, idle staff, wasted resources |
| 4 | **No real-time dashboard** — Management lacked a centralized, live view of all upcoming appointments | Poor visibility and coordination |
| 5 | **No mobile-friendly communication** — No integration with modern messaging platforms (WhatsApp) that customers prefer | Low engagement, missed confirmations |

### Core Requirement

> Build a web-based appointment management system with **automated WhatsApp confirmations** upon booking and **automated reminder messages** sent exactly **1 hour before** each appointment.

---

## 3. Proposed Solution

We designed and built a **three-tier web application** that addresses all identified problems:

```mermaid
graph LR
    A["Customer Booking<br/>(Web UI)"] --> B["Backend API<br/>(Express.js)"]
    B --> C["Database<br/>(Supabase/PostgreSQL)"]
    B --> D["WhatsApp Messaging<br/>(Twilio)"]
    B --> E["Auto Reminder<br/>(Cron + Piggyback)"]
```

### Solution Highlights

| Problem | Solution |
|---------|----------|
| Manual scheduling | Web-based booking form with validation |
| No confirmations | Automatic WhatsApp confirmation via Twilio on booking |
| No reminders | Automated 1-hour-before WhatsApp reminder system |
| No dashboard | Real-time dashboard with auto-refresh every 30 seconds |
| No mobile messaging | WhatsApp integration via Twilio API |

---

## 4. System Architecture

### High-Level Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend (Static Files)"
        UI["index.html<br/>style.css<br/>app.js"]
    end

    subgraph "Backend (Node.js / Express)"
        SERVER["server.js<br/>(Express App)"]
        ROUTES["routes/appointments.js<br/>(REST API)"]
        CRON_LOCAL["cron/reminder.js<br/>(node-cron for local dev)"]
        CRON_VERCEL["api/cron/remind.js<br/>(Vercel Cron handler)"]
        TWILIO_LIB["lib/twilio.js<br/>(SMS + Text builders)"]
        SUPA_LIB["lib/supabase.js<br/>(DB Client)"]
    end

    subgraph "External Services"
        SUPABASE["Supabase<br/>(PostgreSQL Database)"]
        TWILIO["Twilio<br/>(WhatsApp API)"]
        VERCEL["Vercel<br/>(Hosting + Serverless)"]
    end

    UI -->|"HTTP Requests<br/>/api/*"| SERVER
    SERVER --> ROUTES
    ROUTES --> SUPA_LIB
    ROUTES --> TWILIO_LIB
    SUPA_LIB --> SUPABASE
    TWILIO_LIB --> TWILIO
    CRON_LOCAL --> SUPA_LIB
    CRON_LOCAL --> TWILIO_LIB
    CRON_VERCEL --> SUPA_LIB
    CRON_VERCEL --> TWILIO_LIB
    VERCEL -->|"Daily Cron Trigger"| CRON_VERCEL
```

### Architecture Pattern

- **Frontend:** Static HTML/CSS/JS served via Vercel's CDN
- **Backend:** RESTful API built with Express.js, deployed as Vercel Serverless Functions
- **Database:** Supabase (managed PostgreSQL) with real-time capabilities
- **Messaging:** Twilio WhatsApp Business API for SMS/WhatsApp delivery
- **Deployment:** Vercel (serverless, edge-optimized CDN)

---

## 5. Technical Design

### 5.1 Frontend Design

| Aspect | Implementation |
|--------|---------------|
| **Framework** | Vanilla HTML5, CSS3, JavaScript (ES6+) |
| **Typography** | Google Fonts — DM Sans (UI), Space Mono (data) |
| **Theme** | Premium dark-mode UI with glassmorphism effects |
| **Layout** | CSS Grid (2-column: form + dashboard) |
| **Responsiveness** | Mobile-first with breakpoints at 768px and 480px |
| **Animations** | CSS keyframe animations (pulse, spin, slideDown) |
| **Color Palette** | Custom CSS variables: Deep navy (`#0A1628`), Electric blue (`#2563EB`), Success green (`#10B981`) |
| **UX Features** | Loading spinners, inline validation errors, auto-refresh, XSS protection |

### 5.2 Backend Design

| Aspect | Implementation |
|--------|---------------|
| **Runtime** | Node.js with Express.js framework |
| **API Pattern** | RESTful endpoints under `/api/appointments` |
| **Authentication** | CORS-based origin filtering |
| **Error Handling** | Try-catch with graceful error responses and console logging |
| **Environment Config** | dotenv for local development, Vercel Environment Variables for production |

### 5.3 API Endpoints

| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| `POST` | `/api/appointments` | Create new appointment + send WhatsApp confirmation | `{ customer_name, phone_number, appointment_time }` | `201 Created` with appointment data |
| `GET` | `/api/appointments` | Fetch all appointments + trigger reminder check | — | `200 OK` with appointments array |
| `DELETE` | `/api/appointments/:id` | Delete an appointment by ID | — | `200 OK` with success status |
| `GET` | `/health` | Health check endpoint | — | `{ status: "ok" }` |
| `GET` | `/api/cron/remind` | Manual/Cron-triggered reminder check | — | `200 OK` with reminders sent count |

---

## 6. Features & Functionalities

### 6.1 Core Features

#### ✅ Feature 1: Appointment Booking Form
- **Input Fields:** Customer Name, Phone Number (E.164 format), Appointment Date & Time
- **Client-side Validation:**
  - Name: Required field check
  - Phone: E.164 regex validation (`/^\+[1-9]\d{7,14}$/`)
  - Time: Future date enforcement (cannot book past appointments)
- **Visual Feedback:** Inline error messages, red border highlighting on invalid fields
- **Loading State:** Button shows "Sending…" with pulse animation during API call

#### ✅ Feature 2: WhatsApp Confirmation (Automatic)
- **Trigger:** Immediately upon successful appointment booking
- **Channel:** WhatsApp via Twilio API
- **Message Format:**
  ```
  Hi {Customer Name}! Your appointment with El Paso Water Quality
  has been confirmed for {Full Date and Time}. Reply HELP for assistance.
  ```
- **Timezone:** Asia/Kolkata (IST) for accurate time display
- **Database Tracking:** `confirmation_sent` field set to `true` upon successful delivery

#### ✅ Feature 3: Automated 1-Hour Reminder (BONUS Feature)
- **Trigger:** Automatically when appointment is within the next 60 minutes
- **Mechanism:** Dual approach for reliability:
  1. **Piggyback Check:** Runs on every `GET /api/appointments` request (triggered by frontend auto-refresh every 30 seconds)
  2. **Vercel Cron:** Daily scheduled job as backup
- **Message Format:**
  ```
  Reminder: Hi {Customer Name}, your appointment is coming up
  at {Time} today. We look forward to seeing you!
  ```
- **Idempotency:** `reminder_sent` flag prevents duplicate reminders
- **Database Tracking:** `reminder_sent` field set to `true` upon successful delivery

#### ✅ Feature 4: Real-Time Dashboard
- **Auto-Refresh:** Polls backend every 30 seconds for latest data
- **Manual Refresh:** Refresh button with spinning animation
- **Displayed Columns:** Customer Name, Phone, Appointment Time, Status, Confirmation (✓/—), Reminder (✓/—), Delete action
- **"Soon" Badge:** Pulsing orange badge appears for appointments within the next hour
- **Last Updated Timestamp:** Shows exact time of last data refresh

#### ✅ Feature 5: Appointment Deletion
- **Confirmation Dialog:** Browser-native confirm prompt before deletion
- **Immediate UI Update:** Dashboard refreshes after successful deletion

#### ✅ Feature 6: Premium Dark-Mode UI
- **Design Language:** Modern dark theme with glassmorphism, gradient accents, and micro-animations
- **Sticky Header:** With "Live System" pulsing green indicator
- **Responsive Layout:** Adapts seamlessly from desktop to mobile
- **Custom Scrollbar:** Styled to match the dark theme

---

## 7. Tools, Libraries & Services Used

### 7.1 Frontend Technologies

| Tool / Library | Version | Purpose |
|----------------|---------|---------|
| HTML5 | — | Page structure and semantic markup |
| CSS3 | — | Styling with custom properties, Grid, Flexbox, animations |
| JavaScript (ES6+) | — | DOM manipulation, Fetch API, form validation |
| Google Fonts | — | DM Sans (UI font) + Space Mono (data font) |

### 7.2 Backend Technologies

| Tool / Library | Version | Purpose |
|----------------|---------|---------|
| Node.js | 22.x | JavaScript runtime |
| Express.js | 4.18.2 | Web server framework and REST API routing |
| @supabase/supabase-js | 2.39.0 | Supabase client SDK for database operations |
| Twilio | 5.0.0 | WhatsApp/SMS messaging API client |
| node-cron | 3.0.3 | Cron job scheduler (for local development) |
| dotenv | 16.4.1 | Environment variable management |
| cors | 2.8.5 | Cross-Origin Resource Sharing middleware |
| nodemon | 3.0.3 | Auto-restart server during development (dev dependency) |

### 7.3 External Services

| Service | Purpose | Plan |
|---------|---------|------|
| **Supabase** | PostgreSQL database hosting, real-time data | Free tier |
| **Twilio** | WhatsApp Business API for sending messages | Trial ($15.50 credit) |
| **Vercel** | Serverless hosting, CDN, cron jobs | Hobby (Free) |
| **Google Fonts** | Web typography (DM Sans, Space Mono) | Free |

### 7.4 Development Tools

| Tool | Purpose |
|------|---------|
| Vercel CLI | Deployment management from terminal |
| npm | Package manager for backend dependencies |
| Git | Version control |

---

## 8. Database Schema

**Platform:** Supabase (PostgreSQL)  
**Table Name:** `appointments`

| Column | Type | Default | Nullable | Description |
|--------|------|---------|----------|-------------|
| `id` | `uuid` | `gen_random_uuid()` | NO | Primary key, auto-generated |
| `customer_name` | `text` | — | NO | Customer's full name |
| `phone_number` | `text` | — | NO | Phone in E.164 format (e.g., +919515935980) |
| `appointment_time` | `timestamptz` | — | NO | Scheduled appointment date and time (UTC) |
| `status` | `text` | `'scheduled'` | NO | Appointment status (scheduled / completed / cancelled) |
| `confirmation_sent` | `boolean` | `false` | NO | Whether WhatsApp confirmation was sent |
| `reminder_sent` | `boolean` | `false` | NO | Whether 1-hour reminder was sent |
| `created_at` | `timestamptz` | `now()` | NO | Record creation timestamp |

---

## 9. Procedural Working Flow

### 9.1 Appointment Booking Flow

```mermaid
sequenceDiagram
    participant User as Operator (Browser)
    participant FE as Frontend (app.js)
    participant BE as Backend (Express API)
    participant DB as Supabase (PostgreSQL)
    participant TW as Twilio (WhatsApp)
    participant CU as Customer (Phone)

    User->>FE: Fill form & click "Schedule & Send Confirmation"
    FE->>FE: Client-side validation (name, phone, time)
    alt Validation fails
        FE-->>User: Show inline error messages
    end
    FE->>BE: POST /api/appointments {name, phone, time}
    BE->>BE: Server-side validation (E.164 check)
    BE->>DB: INSERT INTO appointments
    DB-->>BE: Return new appointment record
    BE->>TW: Send WhatsApp confirmation message
    TW->>CU: WhatsApp: "Hi {Name}! Your appointment is confirmed for {Date}..."
    TW-->>BE: Message SID (success)
    BE->>DB: UPDATE confirmation_sent = true
    BE-->>FE: 201 Created { appointment, confirmation_sent: true }
    FE-->>User: Success alert + refresh dashboard
```

### 9.2 Automated Reminder Flow

```mermaid
sequenceDiagram
    participant FE as Frontend (Auto-refresh)
    participant BE as Backend (GET /appointments)
    participant DB as Supabase
    participant TW as Twilio
    participant CU as Customer (Phone)

    loop Every 30 seconds (auto-refresh)
        FE->>BE: GET /api/appointments
        BE->>DB: Query: reminder_sent=false AND time BETWEEN now AND now+1hr
        alt Appointments found within 1 hour
            loop For each appointment
                BE->>TW: Send WhatsApp reminder
                TW->>CU: "Reminder: Hi {Name}, your appointment is coming up at {Time}..."
                BE->>DB: UPDATE reminder_sent = true
            end
        end
        BE->>DB: SELECT * FROM appointments ORDER BY time
        DB-->>BE: Return all appointments
        BE-->>FE: 200 OK { appointments: [...] }
        FE-->>FE: Render updated table
    end
```

### 9.3 Appointment Deletion Flow

```mermaid
sequenceDiagram
    participant User as Operator
    participant FE as Frontend
    participant BE as Backend
    participant DB as Supabase

    User->>FE: Click delete button (✕)
    FE->>FE: Show confirmation dialog
    alt User confirms
        FE->>BE: DELETE /api/appointments/:id
        BE->>DB: DELETE FROM appointments WHERE id = :id
        DB-->>BE: Success
        BE-->>FE: 200 OK
        FE->>FE: Refresh dashboard
    end
```

---

## 10. Problems Tackled & Optimizations

### 10.1 Problems Encountered and Solutions

| # | Problem | Root Cause | Solution Applied |
|---|---------|------------|-----------------|
| 1 | **Hardcoded API URL** — Frontend used `http://localhost:3001/api` which broke on Vercel | API base URL was not environment-aware | Implemented dynamic URL detection: uses localhost for development, relative path `/api` for production |
| 2 | **Express `app.listen()` fails on Vercel** — Serverless functions don't bind to ports | Vercel uses function exports, not persistent servers | Added conditional: `app.listen()` only runs locally; `module.exports = app` for Vercel serverless |
| 3 | **`node-cron` doesn't work on Vercel** — No persistent process in serverless | Serverless functions are ephemeral (cold starts) | Created dual reminder system: Vercel Cron endpoint + piggyback check on GET requests |
| 4 | **Vercel Hobby plan limits cron to 1x/day** — Cannot run every 5 minutes on free tier | Vercel pricing restriction | Implemented "piggyback" pattern: reminder check runs on every `GET /api/appointments` request, which fires every 30 seconds via frontend auto-refresh |
| 5 | **Fire-and-forget reminders never completing** — `checkAndSendReminders()` was async without `await` | Vercel kills serverless functions after response is sent | Changed from `checkAndSendReminders().catch(() => {})` to `await checkAndSendReminders()` so it completes before response |
| 6 | **Wrong timezone in WhatsApp messages** — Scheduling 1:10 PM IST showed "2:40 AM" in message | `America/Chicago` timezone was hardcoded in Twilio text builders | Changed timezone to `Asia/Kolkata` (IST) in both `confirmationText()` and `reminderText()` functions |
| 7 | **Cron endpoint blocked by auth** — CRON_SECRET was not configured on Hobby plan | Auth header check returned 401 Unauthorized | Removed CRON_SECRET authorization check for compatibility with free tier |
| 8 | **Twilio messages only reaching one number** — Friend's numbers not receiving WhatsApp | Twilio WhatsApp Sandbox requires recipient opt-in | Documented the sandbox join process: recipients must send `join <keyword>` to the sandbox number |

### 10.2 Optimizations Applied

| Optimization | Description | Impact |
|--------------|-------------|--------|
| **Idempotent Reminders** | `reminder_sent` boolean flag prevents duplicate reminder messages | No customer receives the same reminder twice |
| **Graceful SMS Failure** | Confirmation SMS failure doesn't block appointment creation | Appointment is always saved, even if Twilio is temporarily down |
| **XSS Prevention** | `escapeHtml()` function sanitizes all user-generated content before rendering | Prevents cross-site scripting attacks |
| **E.164 Validation** | Both client-side and server-side phone number validation | Ensures valid phone format reaches Twilio API |
| **Auto-Refresh Dashboard** | 30-second polling interval keeps data current | Operators always see latest appointment status |
| **CSS Custom Properties** | Centralized design tokens in `:root` variables | Easy theme customization, consistent styling |
| **Responsive Design** | CSS Grid with media queries at 768px and 480px | Seamless experience across desktop, tablet, and mobile |
| **Sticky Header** | Header stays fixed with backdrop blur | Navigation remains accessible while scrolling |

---

## 11. Project File Structure

```
epwq-appointment-system/
├── vercel.json                    # Vercel deployment configuration (builds, routes, cron)
├── README.md                      # Project readme
│
├── frontend/                      # Static frontend files (served via Vercel CDN)
│   ├── index.html                 # Main HTML page (semantic, accessible)
│   ├── style.css                  # Complete CSS with dark theme, animations, responsive
│   └── app.js                     # Frontend logic: form handling, API calls, dashboard
│
└── backend/                       # Node.js/Express backend
    ├── server.js                  # Express app setup, middleware, route mounting
    ├── package.json               # Dependencies and scripts
    ├── .env                       # Environment variables (local only, not deployed)
    ├── .env.example               # Template for environment variables
    ├── .gitignore                 # Git ignore rules
    │
    ├── routes/
    │   └── appointments.js        # REST API: POST, GET, DELETE + reminder check
    │
    ├── lib/
    │   ├── supabase.js            # Supabase client initialization
    │   └── twilio.js              # Twilio SMS function + message text builders
    │
    ├── cron/
    │   └── reminder.js            # node-cron scheduler (local development only)
    │
    └── api/
        └── cron/
            └── remind.js          # Vercel Cron endpoint (production reminder handler)
```

---

## 12. Deployment Architecture

### Deployment Platform: Vercel

```mermaid
graph TB
    subgraph "Vercel Edge Network"
        CDN["Global CDN<br/>(Static Files)"]
        SF["Serverless Functions<br/>(Node.js API)"]
        CRON["Vercel Cron<br/>(Daily Trigger)"]
    end

    subgraph "Configuration"
        VJ["vercel.json"]
        ENV["Environment Variables<br/>(Vercel Dashboard)"]
    end

    VJ --> CDN
    VJ --> SF
    VJ --> CRON
    ENV --> SF

    CDN -->|"Serves"| FE["frontend/*<br/>(HTML, CSS, JS)"]
    SF -->|"Runs"| BE["backend/server.js<br/>(Express API)"]
    CRON -->|"Triggers Daily"| CR["backend/api/cron/remind.js"]
```

### Environment Variables (Production)

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side only) |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio authentication token |
| `TWILIO_FROM_NUMBER` | Twilio WhatsApp sender number (`whatsapp:+14155238886`) |

### Vercel Routing Configuration

| Route Pattern | Destination | Type |
|---------------|-------------|------|
| `/api/cron/remind` | `backend/api/cron/remind.js` | Serverless Function |
| `/api/*` | `backend/server.js` | Serverless Function (Express) |
| `/*` | `frontend/*` | Static Files (CDN) |

---

## 13. Security Measures

| Measure | Implementation | File |
|---------|---------------|------|
| **Input Validation (Client)** | Regex validation for E.164 phone, required fields, future date check | `frontend/app.js` |
| **Input Validation (Server)** | E.164 regex check, required fields validation | `backend/routes/appointments.js` |
| **XSS Prevention** | `escapeHtml()` function sanitizes all rendered user content | `frontend/app.js` |
| **CORS Configuration** | Configurable origin filtering via `FRONTEND_ORIGIN` env variable | `backend/server.js` |
| **Environment Variables** | Secrets stored in Vercel environment, not in code | Vercel Dashboard |
| **Service Role Key** | Supabase uses service role key (server-side only, never exposed to frontend) | `backend/lib/supabase.js` |
| **Idempotent Operations** | `reminder_sent` / `confirmation_sent` flags prevent duplicate actions | Database schema |

---

## 14. Outcome & Results

### 14.1 Deliverables Completed

| # | Deliverable | Status |
|---|-------------|--------|
| 1 | Web-based appointment booking form | ✅ Complete |
| 2 | Supabase database integration for persistent storage | ✅ Complete |
| 3 | WhatsApp confirmation on appointment creation | ✅ Complete |
| 4 | Real-time appointment dashboard with auto-refresh | ✅ Complete |
| 5 | Appointment deletion functionality | ✅ Complete |
| 6 | Automated 1-hour reminder via WhatsApp (BONUS) | ✅ Complete |
| 7 | Responsive, premium dark-mode UI design | ✅ Complete |
| 8 | Production deployment on Vercel | ✅ Complete |
| 9 | Client-side and server-side validation | ✅ Complete |
| 10 | XSS protection and security measures | ✅ Complete |

### 14.2 Live System Access

| Resource | URL |
|----------|-----|
| **Production App** | [https://epwq-appointment-system.vercel.app](https://epwq-appointment-system.vercel.app) |
| **API Health Check** | [https://epwq-appointment-system.vercel.app/health](https://epwq-appointment-system.vercel.app/health) |
| **Supabase Dashboard** | [https://supabase.com/dashboard](https://supabase.com/dashboard) |
| **Twilio Console** | [https://console.twilio.com](https://console.twilio.com) |
| **Vercel Dashboard** | [https://vercel.com/jagadeesh2205s-projects/epwq-appointment-system](https://vercel.com/jagadeesh2205s-projects/epwq-appointment-system) |

### 14.3 Key Metrics

| Metric | Value |
|--------|-------|
| Total files | 11 source files |
| Frontend size | ~27 KB (HTML + CSS + JS) |
| Backend dependencies | 6 production + 1 dev |
| API endpoints | 4 (POST, GET, DELETE, Health) |
| Deployment build time | ~9 seconds |
| Dashboard refresh interval | 30 seconds |
| Reminder check window | 60 minutes before appointment |

---

## 15. Future Enhancements

| # | Enhancement | Priority | Description |
|---|-------------|----------|-------------|
| 1 | **Twilio WhatsApp Business Profile** | High | Apply for official WhatsApp Business number to send to any customer without sandbox opt-in |
| 2 | **User Authentication** | High | Add login system for operators (e.g., Supabase Auth) |
| 3 | **Appointment Status Updates** | Medium | Allow marking appointments as completed, cancelled, or rescheduled |
| 4 | **Customer Self-Service Portal** | Medium | Allow customers to view/reschedule their own appointments via a unique link |
| 5 | **Multi-Timezone Support** | Medium | Auto-detect customer timezone based on phone number country code |
| 6 | **Email Notifications** | Low | Send email confirmations in addition to WhatsApp |
| 7 | **Analytics Dashboard** | Low | Charts for appointment trends, no-show rates, and messaging success rates |
| 8 | **Recurring Appointments** | Low | Support for weekly/monthly recurring appointment scheduling |

---

> **Document Prepared By:** EPWQ Development Team  
> **Date:** June 6, 2026  
> **Status:** Production — Live ✅
