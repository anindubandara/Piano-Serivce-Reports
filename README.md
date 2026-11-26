# Piano Service Reports

A small web app for technicians to submit piano service reports from their phone or computer. It installs like an app, works offline, and everything lands in **one Google Sheet** that you own, with photos in Google Drive and an email to you for every new report.

```
piano-service-reports/
├── index.html, app.js, styles.css   ← the app (don't need to touch)
├── admin.js                         ← admin dashboard, PDF report + Excel export
├── vendor/                          ← PDF and Excel libraries (pdf-lib, JSZip — MIT licence)
├── config.js                        ← the ONLY file you edit (paste your script URL)
├── models.js                        ← list of piano models for typing suggestions
├── sw.js, manifest.webmanifest      ← make it installable + offline
├── icons/
└── apps-script/Code.gs              ← paste into Google Apps Script (the "server")
```

**Try it first:** with `config.js` untouched, the app runs in **demo mode**. Technician login: `DEMO01` / `1234`. Admin login: `ADMIN` / `admin`. Demo reports stay on that device only.

---

## Setup (about 15 minutes, one time)

### Step 1: Create the Google Sheet and script

1. Go to [sheets.new](https://sheets.new) and name the sheet, e.g. **Piano Service Reports**. Use a Google account that you'll keep long-term: reports, photos and emails all run from this account.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete everything in `Code.gs`, then paste in the whole contents of `apps-script/Code.gs` and click **Save** 💾.
4. Check the email address at the top (`ADMIN_EMAIL`). It's already set to `anindu.bandara@music.yamaha.com`.
5. In the function dropdown next to **Run**, choose **setup**, then click **Run**.
6. Google will ask for permission. Click **Review permissions**, choose your account, then **Advanced → Go to (project name) (unsafe) → Allow**. The warning appears because you wrote the script yourself and Google hasn't reviewed it. That's normal.

`setup` creates two tabs, **Technicians** and **Reports**, plus a Drive folder called **Piano Service Report Photos**. It also creates **your admin login** (`ADMIN01`) with a random password, which pops up when setup finishes (and is shown in the PIN column of the Technicians tab). Change it to your own if you like. When you reopen the sheet you'll also see a **Service Reports** menu. Use **Send a test email** to check that emails reach your work inbox. If they don't, look in junk or quarantine and allow the sender.

### Step 2: Add your technicians

On the **Technicians** tab, add one row per person:

| Technician ID | PIN | Name | Country | Company / Distributor | Active | Role | Notes |
|---|---|---|---|---|---|---|---|
| ADMIN01 | (password) | Anindu Bandara | UAE | Yamaha Music Gulf | ☑ | Admin | |
| TECH001 | 4821 | Sample Technician | UAE | Yamaha Music Gulf | ☑ | Technician | |

- **ID**: anything unique, e.g. `UZ-SHOWPRO-01`. Letters are matched regardless of upper or lower case.
- **PIN**: 4–6 digits for technicians (leading zeros are kept). For admins, use a longer password with letters and numbers.
- **Role**: `Technician` (submits reports) or `Admin` (sees everyone's reports and can download the PDF and Excel). You can make more than one admin.
- **Active**: untick to lock someone out immediately. Their past reports stay in the sheet.
- Name, country and company are filled into each of their reports automatically.
- To reset a PIN, change it here and tell the technician.

Delete the sample technician row (or change it) before going live.

### Step 3: Deploy the script as a web app

1. In Apps Script, click **Deploy → New deployment**.
2. Click the ⚙️ gear next to "Select type" and choose **Web app**.
3. Set **Execute as:** `Me` and **Who has access:** `Anyone`.
   (*Anyone* means the app can reach it without a Google login. The script still checks the Technician ID and PIN on every request.)
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. Optional check: paste that URL into a browser. You should see `{"ok":true,"app":"Piano Service Reports",...}`.

### Step 4: Connect the app and publish it on GitHub Pages

1. Open `config.js` and paste the URL between the quotes:
   ```js
   API_URL: 'https://script.google.com/macros/s/AKfy.../exec',
   ```
2. Create a new GitHub repository (e.g. `Piano-Service-Reports`) and upload **all** the files and folders, keeping the same structure.
3. In the repo go to **Settings → Pages**, set **Source: Deploy from a branch**, then **Branch: main / (root)** → **Save**.
4. After a minute, your app is live at `https://<your-username>.github.io/Piano-Service-Reports/`.

### Step 5: Test, then send it out

Log in with a test technician, submit a report with a photo, and check the row in the sheet, the photo in Drive and the email. Then send each technician the link plus their ID and PIN.

**Installing it as an app:**
- **iPhone / iPad (Safari):** Share button → **Add to Home Screen**.
- **Android (Chrome):** the app shows an **Install** button, or use the menu ⋮ → **Install app**.
- **Windows / Mac (Chrome or Edge):** the install icon in the address bar.

Technicians need to be online the first time they log in. After that, the app opens and saves reports with no connection, and sends them when the phone is back online.

---

## Admin dashboard

Log in on the normal login page with your admin ID and password. Instead of the technician screen you get:

- **Filters**: date range, country, technician, service type, free-text search, and an option to include deleted reports. The totals and the report list update as you filter.
- **Download PDF report**: a printable A4 landscape report of whatever is filtered. Page 1 is a summary (totals, services, reports per month, by country, by technician, most serviced models), followed by a table of every report. Very long comments are shortened in the PDF; the full text is in the Excel file.
- **Download Excel (raw data)**: an .xlsx file with every field of the filtered reports (one row each, with filters and frozen headers), plus a Technicians tab (PINs are never included).
- Tap any report to see its full details and open its photos in Google Drive. Only you, as the sheet owner, can open the photo links.
- **Submit a report myself** and **Open Google Sheet** shortcuts.

The admin dashboard needs an internet connection to load the latest data. If you're offline, it shows the data from your last visit.

## Day to day

- **All reports** are on the **Reports** tab. The header row has filters, so you can sort or filter by model, country, service type (the Tuning, Regulation, Voicing and Repair columns are tick boxes) or date. Use **File → Download** for Excel or CSV.
- **Photos** are in the Drive folder, named `date_techID_model_serial_…jpg`. Links are also in the Photo 1–3 columns.
- **Deleted reports** aren't erased. Their Status changes to `Deleted` and they disappear from the technician's app. Filter Status = Active for clean numbers.
- **Edits**: when a technician edits a report, the row updates and **Last Edited** is set. To also get emails for edits, set `EMAIL_ON_EDIT: true` in `Code.gs` (then redeploy, see below).
- **Model suggestions**: to add models, edit the lists in `models.js` and upload the file to GitHub.

### Changing the script later (important)

After any change to `Code.gs`: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. This keeps the same URL. If you choose *New deployment* instead, you get a new URL and would have to update `config.js`.

Changes to the app files on GitHub reach technicians automatically the next time they open the app while online.

---

## Limits worth knowing

- **Emails:** a free Gmail account can send about 100 emails a day; Google Workspace accounts about 1,500. Reports still save if the limit is hit, but the email is skipped.
- **Storage:** photos are resized on the phone to about 200–400 KB each, so a free account's 15 GB holds tens of thousands of reports.
- **Speed:** each submission takes a few seconds (Google Apps Script isn't instant). With photos on slow mobile data, allow up to ~30 seconds. The app shows "Sending…" and keeps the report safe until it's confirmed.
- **Security:** ID + PIN is a light login, suited to keeping data tidy and knowing who sent what. It isn't designed for sensitive personal data. Wrong PINs are locked out for 15 minutes after 8 attempts. Each technician can only see, edit or delete their own reports.
