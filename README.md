# JobTracker

Track job applications, review hiring trends, and export filtered results from the web or Android app. Both apps use the same Google Sheet as the source of truth and connect through Google OAuth.

**Web app** [jobs.hxndev.com](https://jobs.hxndev.com)

## Highlights

- **Google Sheets is the database.** Reads + writes go directly to your sheet.
- **Browser-only OAuth.** Google Identity Services (token model) — no client secret,
  no refresh token, no backend.
- **Real CRUD.** Add / edit applications, change status, open the job link.
- **Search, filter & sort** by status, application month, city, site, date, and
  "days since". These filters also recalculate every dashboard insight.
- **Handles the messy sheet** — mixed date formats, the `Hybird` typo, and the
  hidden `=HYPERLINK()` job links are all parsed correctly.
- **Never breaks your formulas.** The "Days Since Applied" formula column is never
  overwritten.

## Tech stack

| Project | Stack |
| --- | --- |
| `apps/web` | React, Vite, Tailwind CSS, Framer Motion, Recharts, ExcelJS |
| `apps/mobile` | Expo, React Native, Expo Router, TanStack Query, SecureStore |
| `packages/shared` | JavaScript helpers for application records and filtering |
| Data and sign-in | Google Sheets API and Google OAuth |

## How the sheet is mapped

Both `Switzerland` and `International` have decorative rows (title in row 1, group headers in row 2,
column headers in row 3), so data starts at **row 4**. Columns:

| Col | Field | Notes |
| --- | ----- | ----- |
| A | Job ID | auto-generated `CH-###` or `INT-###` by tab |
| B | Date Applied | parsed from `dd.mm.yy` and `dd.mm.yyyy` |
| C | Job Title | |
| D | Company | |
| E | Location | |
| F | Language | |
| G | Work Mode | Legacy column preserved for existing sheet data; no longer shown in the apps |
| H | Job Site | |
| I | Status | |
| J | Days Since Applied | **read-only formula — never written** |
| K | Job URL | stored as `=HYPERLINK(url,"Open Job")` |
| L | Rejection Reason | optional free-text note |
| M | Stages Reached | Screening and/or Interview, retained after rejection |

Choose a tab before adding or editing applications. Date filters use the application
date. Past week includes today and the preceding six days. Combine a current status
with a reached stage to find past interviews. For older rejections, mark known
stages manually. Changes made directly in Sheets cannot record previous statuses automatically.

## Local setup

```bash
pnpm install
cp apps/web/.env.example apps/web/.env
cp apps/mobile/.env.example apps/mobile/.env
pnpm dev:web
# In a separate terminal for Android development
pnpm dev:mobile
```

### Environment variables

| Variable | Public-safe? | Description |
| -------- | ------------ | ----------- |
| `VITE_GOOGLE_CLIENT_ID` | ✅ | OAuth Web Client ID (no secret) |
| `VITE_SPREADSHEET_ID` | ✅ | ID from the sheet URL |
| `VITE_SHEET_NAME` | ✅ | Tab name (`Switzerland`) |

## Google Cloud setup (one-time)

1. Create a project at https://console.cloud.google.com.
2. **APIs & Services → Library →** enable **Google Sheets API**.
3. **OAuth consent screen:** User type *External*, keep status **Testing**, and add
   your own Gmail as a **Test user**. (Testing mode lets you use the sensitive
   `spreadsheets` scope without app verification.)
4. **Credentials → Create credentials → OAuth client ID → Web application.**
   - Authorized JavaScript origins:
     - `http://localhost:5173`
     - `https://jobs.hxndev.com`
   - Copy the **Client ID** into `.env` (and as a deployment env var).

## Deployment

Configure the web environment variables for the web hosting project. Add the deployed
origin to the Google OAuth Web client and use the mobile environment template to
configure Android sign-in.

## Roadmap

- **Done:** Applications table (search / filter / sort, rejected hidden by default
  with a toggle and red highlight) + a **Dashboard** with KPIs and charts
  (applications over time, status breakdown, top locations, and job sites).
- **Next:** Kanban with drag-drop, auto-refresh, conflict detection.

## License

MIT
