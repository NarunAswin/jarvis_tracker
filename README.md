# Jarvis Track - Time Tracking & Project Hours Management

A modern time tracking and project hours management system powered entirely by **Google Sheets** as the database.

## Tech Stack

- **Next.js 15+** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Shadcn UI** components
- **React Hook Form** + **Zod** validation
- **Recharts** for analytics
- **Google Sheets API** (`googleapis`) — the only data store

## Features

- Dashboard with stats cards and charts (bar, pie, line, area)
- Full project CRUD with search, filter, and sort
- Time entry management with validation
- Automatic hour calculation (Clocked, Consumed, Balance)
- Project details with progress bar and burn-down chart
- Reports with CSV, Excel, PDF export and print
- Calendar view for time entries
- Dark/light mode
- Hours allocation warnings
- Low balance alerts

## Setup

### 1. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project and enable the **Google Sheets API**
3. Create a **Service Account** and download the JSON key
4. Note the `project_id`, `client_email`, and `private_key`

### 2. Google Spreadsheet Setup

Create a Google Spreadsheet with two sheets:

**Sheet: `Projects`**

| ID | Project Name | Client Name | Description | Allocated Hours | Clocked Hours | Consumed Hours | Balance Hours | Status | Created Date |

**Sheet: `Time Entries`**

| ID | Project ID | Project Name | Employee Name | Date | Task Title | Task Description | Hours Worked | Created Date |

Share the spreadsheet with your service account email (Editor access).

### 3. Environment Variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Configure your credentials in the `.env` file. Here is how to obtain each value:

- **`GOOGLE_PROJECT_ID`**: The **Google Cloud Project ID** where your API is enabled. You can find this on the Google Cloud Console Dashboard.
- **`GOOGLE_CLIENT_EMAIL`**: The **Service Account email** created in your Google Cloud project (e.g., `your-service-account@your-project.iam.gserviceaccount.com`).
- **`GOOGLE_PRIVATE_KEY`**: The **Service Account private key** from the downloaded JSON credential file. Copy the entire `"private_key"` value from the JSON, keeping the quotes and `\n` characters intact.
- **`GOOGLE_SHEET_ID`**: The **Spreadsheet ID** extracted directly from the Google Sheets URL. For example, in the URL `https://docs.google.com/spreadsheets/d/abc123xyz789/edit`, the ID is `abc123xyz789`.

```env
GOOGLE_PROJECT_ID=your-project-id
GOOGLE_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID=your-spreadsheet-id-from-url
```

### 4. Run the Application

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
app/
  (dashboard)/          # All application pages
    page.tsx            # Dashboard
    projects/           # Project management
    time-entries/       # Time entry management
    reports/            # Reports & exports
    settings/           # Setup guide
  api/                  # API routes (Google Sheets CRUD)
components/
  dashboard/            # Charts and stat cards
  layout/               # Sidebar, header
  projects/             # Project forms and tables
  time-entries/         # Time entry forms and calendar
  ui/                   # Shadcn UI components
lib/
  googleSheets.ts       # Google Sheets service layer
  types.ts              # TypeScript types
  schemas.ts            # Zod validation schemas
  export.ts             # Report export utilities
```

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| GET/POST | `/api/projects` | List/create projects |
| GET/PUT/DELETE | `/api/projects/[id]` | Project CRUD |
| GET/POST | `/api/time-entries` | List/create entries |
| GET/PUT/DELETE | `/api/time-entries/[id]` | Entry CRUD |
| GET | `/api/dashboard` | Dashboard analytics |

## Hour Calculation Logic

When a time entry is created, updated, or deleted:

1. Sum all `Hours Worked` for the project → **Clocked Hours**
2. **Consumed Hours** = Clocked Hours
3. **Balance Hours** = Allocated Hours − Clocked Hours
4. Projects sheet is automatically updated
5. Warning shown if balance goes negative

## License

MIT
