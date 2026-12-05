# Bigbasket ITAM

Internal IT asset management workspace for Bigbasket — asset register and lifecycle, employee equipment requests, inventory, warranties, write-offs, invoices, and notifications. Self-hosted: Node.js API + SQLite.

## Stack

- **Frontend**: React 18 + TypeScript + Vite 5 + Tailwind CSS
- **Backend**: Node.js + Express API server (`server/`)
- **Database**: SQLite (`server-data/itam.db`) — file-based, zero-config
- **Auth**: email + password with scrypt hashing and signed JWT sessions (7-day expiry outside localhost; no expiry on localhost), plus Google Identity Services sign-in
- **Document OCR**: Tesseract.js CPU OCR + local field rules for invoices, purchase orders, and asset/serial documents; no OpenAI dependency
- **Optional AI Assistant**: OpenAI (gpt-4o-mini) for aggregate-only operational Q&A, called server-side when configured

## Setup

```bash
npm install
npm run dev
```

`npm run dev` starts both the API server (port 3001) and the Vite dev server. The first account you create is automatically assigned the `admin` role; every later signup becomes `employee`.

The first scan downloads the English OCR model and caches it in `DATA_DIR/tesseract-cache`; later scans use that local cache. To preinstall the model on a connected server for a network-isolated machine, run one scan, then copy the `tesseract-cache` directory together with the app's `DATA_DIR`. Alternatively, place `eng.traineddata` in a local folder and set `TESSDATA_DIR` to that folder before starting the API. Scanned PDFs are rendered and OCR'd for up to the first five pages. Processing uses one reusable OCR worker at a time to limit CPU contention.

For a local PC/server deployment, use Node.js 22, run `npm install`, then `npm run dev`. The API and OCR processing run on the same machine; keep `DATA_DIR` on persistent storage and restrict its access because it contains uploaded source documents and extracted text. No GPU, OpenAI API key, or external OCR executable is required. `OPENAI_API_KEY` remains optional for the separate AI Assistant only.

Google sign-in uses an OAuth 2.0 **Web application** client ID from Google Cloud Console. Workspace admins can configure the client ID under **Settings → Email Settings** and add each app origin (for local development, `http://localhost:5173`) under **Authorized JavaScript origins** in Google Cloud. The client ID may also be supplied through `GOOGLE_CLIENT_ID` in the API environment. The Google Identity Services button verifies the user's Google ID token on the API; successful sign-in creates or links an account by verified email and opens the Operations dashboard. New Google accounts follow the normal first-user-admin / later-user-employee policy.

Asset imports can also read a private Google Sheet directly. Enable the Google Sheets API in the same Google Cloud project as the OAuth web client, add the `https://www.googleapis.com/auth/spreadsheets.readonly` scope to the OAuth consent configuration, and authorize the app's origin. In the Asset Register, choose **Upload Data → Google Sheets**, authorize with an account that can view the sheet, and paste its URL. The importer lists the workbook's tabs for selection, validates the selected tab using the same required columns and 1,000-row limit as Excel imports, then previews duplicate rows by Asset Tag or Serial Number against both the selected tab and the Asset Register. Duplicate rows are skipped when the user confirms import; non-duplicate rows are imported.

## Environment (`.env`)

Copy `.env.example` to `.env`:

- `PORT` — API server port (default 3001)
- `VITE_API_URL` — API base URL used by the frontend
- `JWT_SECRET` — strong random secret for session signing (generated for you in `.env`)
- `DATA_DIR` — where the SQLite database and uploaded files live (git-ignored)
- `GOOGLE_CLIENT_ID` — Google OAuth Web Client ID used by the API to verify Google ID tokens
- `VITE_GOOGLE_CLIENT_ID` — the same Google OAuth Web Client ID, exposed to the browser by Vite
- `TESSDATA_DIR` — optional local directory containing uncompressed `eng.traineddata` for offline OCR model provisioning
- `OPENAI_API_KEY` — optional server-side key for the separate AI Assistant only; invoice and document scanning never call OpenAI
- `MANAGEENGINE_CLIENT_ID`, `MANAGEENGINE_CLIENT_SECRET`, `MANAGEENGINE_REFRESH_TOKEN` — optional server-side Zoho OAuth credentials for Endpoint Central Cloud. These must never use a `VITE_` prefix.
- `MANAGEENGINE_API_BASE_URL` — optional Endpoint Central API base URL (defaults to `https://endpointcentral.manageengine.in`)
- `MANAGEENGINE_OAUTH_URL` — optional Zoho OAuth token URL (defaults to `https://accounts.zoho.in/oauth/v2/token`)

The ManageEngine integration status and connection test are available to workspace admins under **Settings → ManageEngine**. Configure credentials in the API server's `.env` and restart the server. The connection test verifies read access to computer inventory and the user directory. Asset/warranty data write-back is not enabled until the supported Endpoint Central write API is confirmed.

Gmail email delivery is available to workspace admins under **Settings → Email Settings**. Set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, and `GMAIL_SENDER_EMAIL` in the API server's `.env`, grant the Gmail send scope, and restart the server. Send a test email from Settings to verify the integration. Enable **Email notifications** under Notifications to deliver supported workflow updates to users' registered work email addresses.

## Roles

`admin`, `it_asset_manager`, `finance_officer`, `approver`, `employee`, `auditor` — enforced by the API on every endpoint, mirroring the original row-level security model:

- **Read** operational data: any active signed-in user
- **Assets**: write = admin / it_asset_manager, delete = admin
- **Invoices**: create, update, and local OCR extraction = admin / finance_officer; delete = admin
- **Employee asset requests**: submit = active employee / admin / asset manager; review = admin / asset manager; employees see only their own requests
- **Employee asset assignments**: create, update, delete, and Excel export = admin / asset manager; employees can view their own assignments
- **Write-offs**: request = admin / asset manager; final approve/reject = admin; approval retires the asset and writes an asset event
- **Inventory receipts**: create/update = admin / asset manager
- **Documents**: private per-user; admin / finance_officer / auditor can read all
- **Audit log**: admin / auditor read-only
- **User management**: admin only; admins can create users, assign workspace roles, and deactivate/reactivate accounts. The workspace always retains at least one active administrator, and account changes retain the user's operational history.

## Production notes

- **Render API deployment**: deploy the Express API on Node 22 with persistent storage for SQLite, uploads, and the cached OCR model; set a strong `JWT_SECRET` and configure `DATA_DIR` to the persistent disk mount. Set `GOOGLE_CLIENT_ID` and `OPENAI_API_KEY` only if those optional services are configured. Verify `https://<service>.onrender.com/api/health` returns `{"ok":true,"service":"itam-api"}`. For the GitHub Pages frontend, add a repository variable named `VITE_API_URL` with the API origin (for example, `https://<service>.onrender.com`). The Pages workflow passes this variable into the Vite build; without it, sign-in requests go to GitHub Pages, which does not host the API. Set `VITE_GOOGLE_CLIENT_ID` to the same Google client ID if enabling browser Google sign-in, then rebuild and redeploy the frontend. Persistent-disk plans are required; without persistent storage, SQLite data, uploaded documents, and the cached OCR model will not survive instance replacement.
- Goods receipt numbers are issued by the server from sequences — clients never invent identifiers.
- Asset registration and lifecycle actions write timestamped events with the acting user. Asset managers can assign, return, transfer, quarantine, retire, audit, and record maintenance start/completion from the asset history.
- Admins and asset managers can bulk-register assets from the Asset register using the downloadable Excel template. Imports validate the complete `.xlsx` file and reject invalid rows or duplicate asset tags before saving any assets.
- Lifecycle status and custodian changes use the asset event endpoint so they cannot bypass the history record; audit and maintenance updates are committed together with the asset change.
- Employee asset management includes an employee assignment register (employee ID, designation, department, asset model and serial, date of joining, and remarks) with admin/asset-manager create, edit, delete, and Excel export. Employee equipment requests retain their separate approval queue and notify asset managers. Write-offs require admin review; approval retires the asset and adds a traceable lifecycle event.
- Inventory shows available registered assets alongside goods receipt history. Asset registration and Excel imports capture warranty start and end dates; the API validates their format and ordering. Warranty Reports derives active, expiring, expired, and unknown coverage from non-retired registered assets, with manufacturer/status filters, a 12-month forecast, lifecycle-age views, and PDF/Excel/CSV exports. Report rows link to asset history, and the asset register, dashboard, and operations guide link back to warranty reporting. Dell, Lenovo, HP, and Apple assets include a shortcut to the official lookup page that copies the serial number for manual verification; this does not automatically retrieve or save warranty information because the linked consumer portals do not expose a configured API integration.
- Profile settings update the signed-in user's name and department. Workspace administrators can configure company details, branding, approval defaults, notification preferences, AP escalation, and priority-based service-level targets; these settings are stored in SQLite. Notifications are per-user, with read state stored in SQLite. Email notifications use the optional server-side Gmail integration.
- User management creates accounts with an admin-assigned role and password; deactivated accounts cannot sign in, and their asset/workflow/audit history remains intact.
- AI Assistant answers using aggregate workspace counts only; it does not receive employee-level records and cannot change data. Configure `OPENAI_API_KEY` in the API server environment and restart the server to enable it. Its connection indicator reports whether a key is configured, not whether that key is valid. Document scanning never uses this key.
- Uploaded documents are stored under `DATA_DIR/uploads/` with SHA-256 checksums and are served only to permitted roles.
- For production, run behind HTTPS, set a strong `JWT_SECRET`, restrict `DATA_DIR` permissions, and back up `server-data/`. To move to PostgreSQL later, the schema maps 1:1 (TEXT ids replace UUIDs, REAL replaces numeric, TEXT stores ISO timestamps/JSON).

## Verify

```bash
npm run lint
npm run typecheck
npm run build
```
