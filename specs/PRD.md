# PRD.md - Daily Quote Digital Signage Application

## 1. Executive Summary
A high-aesthetic web application and digital signage endpoint that displays daily scheduled or dynamic quotes over curated high-resolution backgrounds. Designed for both desktop/mobile viewers and dedicated full-screen digital signage software (e.g., Xibo). Includes a comprehensive admin dashboard for quote scheduling, tag matching, audio speech configuration, and background asset management.

## 2. Tech Stack Requirements
* Framework: Next.js (App Router, React 19)
* Styling: Tailwind CSS, Lucide Icons, Framer Motion
* Database & ORM: SQLite or PostgreSQL with Prisma ORM
* Auth: NextAuth.js or Iron-Session (Single-admin credential flow)
* File Storage: Local storage (with `/uploads` static serving) or S3 / Uploadthing
* Integration APIs: Unsplash API, Web Speech API (with fallback TTS)

## 3. Core Capabilities & Architecture

### A. Quote & Background Matching Engine
1. Priority Logic:
   * **Scheduled Quote**: Check for a quote assigned to today (`SPECIFIC_DATE` or within `startDate`/`endDate`).
   * **Favorite / Random**: If no schedule matches, pick from `isFavorite` quotes or general pool.
2. Loose Tag Matching Algorithm:
   * Attempt exact match between quote tags and background image tags.
   * If no direct match, query custom uploaded background images containing *any* matching tag.
   * Fallback to general `isFavorite` custom uploaded backgrounds.
   * Final fallback: Fetch a high-resolution photo from Unsplash API using the primary quote tag as a search term.

### B. Admin Timezone & Refresh Logic
* **Global Refresh Trigger**: Admin configures the exact daily refresh time (e.g., `06:00 AM`) along with their preferred Timezone (e.g., `America/New_York`).
* **Server Schedule Engine**: Server calculates daily active quote standardizing against admin timezone.
* **Client Auto-Refresh**: Front-end page maintains a light interval check or WebSocket event to smoothly swap quotes at the precise refresh window without requiring a full browser reload.

### C. Public Display & Interactive Signage
* **Auto-Resizing Typography**: Fluid layout engine maximizing font size without overflow or scrollbars.
* **Audio Readout (TTS)**: Dedicated trigger button executing Text-to-Speech using the admin-configured BCP-47 language tag (e.g., `en-US`, `fr-FR`, `es-ES`).
* **Upvote System**: Lightweight client-side quote upvoting (persisted via API with rate-limiting / cookie lock to prevent spam).
* **Kiosk & Signage Features**:
  * Automatic Screen Wake Lock activation (`navigator.wakeLock`).
  * Auto-hiding cursor after 3 seconds of inactivity.
  * Clean, borderless layout with zero scrollbars (`overflow: hidden`).

---

## 4. Prisma Database Schema

```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

enum ScheduleType {
  RANDOM
  SPECIFIC_DATE
  DATE_RANGE
}

enum ImageSource {
  UNSPLASH
  CUSTOM_UPLOAD
}

model SystemSettings {
  id               Int      @id @default(1)
  adminTimezone    String   @default("UTC")
  refreshTime      String   @default("00:00") // HH:mm format
  ttsLanguage      String   @default("en-US")
  ttsVoice         String?  
  updatedAt        DateTime @updatedAt
}

model BackgroundImage {
  id               String      @id @default(uuid())
  source           ImageSource
  url              String
  blurHash         String?
  photographerName String?
  photographerUrl  String?
  tags             String      // Comma-separated or JSON array string
  isFavorite       Boolean     @default(false)
  quotes           Quote[]
  createdAt        DateTime    @default(now())
}

model Quote {
  id                 String           @id @default(uuid())
  content            String
  author             String?
  tags               String           // Comma-separated or JSON array string
  isFavorite         Boolean          @default(false)
  upvotes            Int              @default(0)
  scheduleType       ScheduleType     @default(RANDOM)
  scheduledDate      DateTime?
  startDate          DateTime?
  endDate            DateTime?
  customBackgroundId String?
  customBackground   BackgroundImage? @relation(fields: [customBackgroundId], references: [id])
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt
}

