# Piano Service Reports

> **Updating from the earlier version?** Jump to [Upgrading an existing setup](#upgrading-an-existing-setup).

A small web app for technicians to submit piano service reports from their phone or computer. It installs like an app, works offline, and everything lands in **one Google Sheet** that you own, with photos in Google Drive and an email to you for every new report.

```
piano-service-reports/
├── index.html, app.js, styles.css   ← the app (don't need to touch)
├── admin.js                         ← admin dashboard, PDF report + Excel export
├── vendor/                          ← PDF and Excel libraries (pdf-lib, JSZip — MIT licence)
├── config.js                        ← the ONLY file you edit (paste your script URL)
├── models.js                        ← piano models + official YRMS product codes (from the YRMS product list)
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

| Technician ID | PIN | Name | Country | Company / Distributor | Active | Role | Service Center Name | Distributor Code | Notes |
|---|---|---|---|---|---|---|---|---|---|
| ADMIN01 | (password) | Anindu Bandara | UAE | Yamaha Music Gulf | ☑ | Admin | | | |
| THOM01 | 2468 | Sudhimon Manikuttan | UAE | Thomsun Trading Establishment | ☑ | Technician | Thomsun Service Center | (YRMS code) | |

- **ID**: anything unique, e.g. `UZ-SHOWPRO-01`. Letters are matched regardless of upper or lower case.
- **PIN**: 4–6 digits for technicians (leading zeros are kept). For admins, use a longer password with letters and numbers.
- **Role**: `Technician` (submits reports) or `Admin` (sees everyone's reports and can download the PDF and Excel). You can make more than one admin.
- **Country**: write it in full (e.g. `UAE`, `South Africa`, `Uzbekistan`). It's used for the Customer Country Code in the work-system file.
- **Service Center Name / Distributor Code**: exactly as YRMS expects them (e.g. `Take Note` / `TUNI`). They go into every work-system row for that technician's reports.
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

## What technicians fill in

Piano model (typing "u1j" or "c3x" shows suggestions such as U1J, C3X, GB1K SC3, DC3X ENPRO), serial number, color (Polished Ebony, Polished White, or Other Special Finish with a dropdown of the finishes that model comes in, e.g. PM – Polished Mahogany), service date, location (Showroom, Music School/Institute, Customer Residence, Rental Company/Rental Piano or Other: the type of place only, never an address), services done, re-repair Yes/No, optional comments, optional parts used (up to 4, with quantity) and up to 3 photos. Their name, country and company are added automatically. Customer and location details are not collected.

Technicians never see the long YRMS codes. The admin work-system download converts **model + color** into the official product code, e.g. C3X + Polished White → `C3 PWH//X.LZ.WITH BENCH`.

### Choosing which official code is used (Product Codes tab)

Many models have several YRMS codes for the same finish (AZ / LZ market codes). The app picks one automatically. To use a different code, add a row on the **Product Codes** tab of the Google Sheet:

| Model | Finish Code | Product Code |
|---|---|---|
| U1J | PE | U1J PE//LZ WITH BENCH |

Finish codes: PE (ebony), PWH (white), PM, PAW, SAW, PDAW, PBIV, SDW and so on. Leave Finish Code empty to use that code for every finish of the model. You can also add rows for models that aren't in the product list (e.g. older pianos), and the export will use them. Changes apply the next time you press **Refresh data** on the dashboard.

## Parts finder (Parts tab)

Technicians open **Parts finder** from the home screen (or the account menu), pick the piano model and type a rough description such as "hammer", "damper felt" or "key bush". Spelling mistakes are tolerated, and typing a part number also works. Only the part number and description are shown, never prices or stock. The list is saved on the phone, so searching works offline after the first time the app is opened online.

The list lives on the **Parts** tab of the Google Sheet, one row per part:

| Part Number | Description | Models | Section | Active | Notes |
|---|---|---|---|---|---|
| (part no.) | Hammer assembly, bass | U1J, U3J | Action | | |
| (part no.) | Repetition spring | C1X-C7X | Action | | |

- **Models**: the models the part fits, separated by commas. Ranges like `C1X-C7X` work. Leave it blank for parts that fit every model. A short name such as `U1` also matches U1J, U1H and so on.
- **Section** (optional): e.g. Action, Keys, Pedals, Strings. It is searchable too.
- **Active**: leave blank to show the part. Type FALSE to hide it without deleting the row.

**Loading the handbook parts:** `parts-seed.csv` (in the app files) holds all 2,632 parts from the Piano Service Parts Handbook (2012). In the Google Sheet, use **Service Reports → Import parts from handbook file**. It adds every part that isn't on the Parts tab yet and never changes rows that are already there, so it is safe to run again. The first time, Google asks you to allow the script to "connect to an external service": that is it downloading parts-seed.csv from your GitHub Pages site.

Add, fix or hide rows any time. Phones download the changes the next time they open the Parts finder online (or tap **Check for updates**). No app update is needed.

**Parts used on a report:** on the report form, technicians can tap **Find a part** (searches the same list, with the piano model already filled in) or **Type a part number** for parts not in the list yet, and set a quantity. This section is optional. Parts appear in the report detail, the PDF, a **Parts Used** column in the raw Excel, and in **Part Code / Part Qty One–Four** of the work-system file. Four is the limit because the work-system file has four part slots.

## Languages

Technicians can use the app in English, Русский, العربية, Français or हिन्दी. They pick it from the dropdown on the login screen or in the account menu; it is remembered on that phone, and the first time it follows the phone's language. Arabic switches the screens to right-to-left.

- Only what technicians see is translated. Saved data (services, locations, colors) is always stored in English, so the Google Sheet, admin exports and the YRMS file are unchanged.
- Comments stay in whatever language the technician typed. Part descriptions, model names and colour codes stay as they are.
- Parts finder searches use English part names, so technicians describe parts in English (the hint says so in each language).
- The admin dashboard is always English.
- All wording lives in **i18n.js**. To fix a translation, edit the text for that language there and upload the file. Keep anything in {curly brackets} as it is.

## My summary (technicians)

Each technician has a **My summary** button on the home screen (and in the menu). It downloads a PDF or Excel summary of **their own reports only**, filtered by month, model and service type, in their chosen language. The file is built on the phone from the reports the app already has, so it also works offline. Reports not yet sent are included and marked "Not sent".

## Admin dashboard

Log in on the normal login page with your admin ID and password. Instead of the technician screen you get:

- **Filters**: date range, country, technician, service type, free-text search, and an option to include deleted reports. The totals and the report list update as you filter.
- **Download PDF report**: a printable A4 landscape report of whatever is filtered. Page 1 is a summary (totals, services, reports per month, by country, by technician, most serviced models), followed by a table of every report. Very long comments are shortened in the PDF; the full text is in the Excel file.
- **Download for work system**: the YRMS *Standardized Work Orders* file (same 29 columns, sheet name, text cells and DD/MM/YYYY dates as your template), ready to upload. It uses the filtered reports and always leaves out deleted ones, so filter by month first. The file is named like `Standardized_Work_Orders_Nov_2026.xlsx`. Before downloading it warns you about anything that needs fixing, e.g. a technician without a Distributor Code.

  How each column is filled: Job Id 1, 2, 3… · Serial Number from the report · Product Code converted from model + color · WARRANTY `No` · RE-REPAIR from the report · STATUS `Closed` · Repair In Date and Job Done Date = service date · Issue Reported `Undefined` · Problem Found = comments · Action Taken = services · Customer Name `N/A` · email `test@test.com` · country code from the technician's country · phone `123456789` · Sale Date and parts blank · charges `0` · Service Center Name and Distributor Code from the Technicians tab.
- **Download Excel (raw data)**: an .xlsx file with every field of the filtered reports (one row each, with filters and frozen headers), plus a Technicians tab (PINs are never included).
- Tap any report to see its full details and open its photos in Google Drive. Only you, as the sheet owner, can open the photo links.
- **Submit a report myself** and **Open Google Sheet** shortcuts.

The admin dashboard needs an internet connection to load the latest data. If you're offline, it shows the data from your last visit.

## Day to day

- **All reports** are on the **Reports** tab. The header row has filters, so you can sort or filter by model, country, service type (the Tuning, Regulation, Voicing and Repair columns are tick boxes) or date. Use **File → Download** for Excel or CSV.
- **Photos** are in the Drive folder, named `date_techID_model_serial_…jpg`. Links are also in the Photo 1–3 columns.
- **Deleted reports** aren't erased. Their Status changes to `Deleted` and they disappear from the technician's app. Filter Status = Active for clean numbers.
- **Edits**: when a technician edits a report, the row updates and **Last Edited** is set. To also get emails for edits, set `EMAIL_ON_EDIT: true` in `Code.gs` (then redeploy, see below).
- **Product codes**: `models.js` is built from the YRMS product list (PIANO_PRODUCTS.csv, Nov 2026). For a new or missing code, the quickest fix is a row on the Product Codes tab; for a big change to the YRMS list, send me the new CSV and I'll regenerate `models.js`.

### Changing the script later (important)

After any change to `Code.gs`: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. This keeps the same URL. If you choose *New deployment* instead, you get a new URL and would have to update `config.js`.

Changes to the app files on GitHub reach technicians automatically the next time they open the app while online.

---

## Limits worth knowing

- **Emails:** a free Gmail account can send about 100 emails a day; Google Workspace accounts about 1,500. Reports still save if the limit is hit, but the email is skipped.
- **Storage:** photos are resized on the phone to about 200–400 KB each, so a free account's 15 GB holds tens of thousands of reports.
- **Speed:** each submission takes a few seconds (Google Apps Script isn't instant). With photos on slow mobile data, allow up to ~30 seconds. The app shows "Sending…" and keeps the report safe until it's confirmed.
- **Security:** ID + PIN is a light login, suited to keeping data tidy and knowing who sent what. It isn't designed for sensitive personal data. Wrong PINs are locked out for 15 minutes after 8 attempts. Each technician can only see, edit or delete their own reports.

---

## Upgrading an existing setup

For when you already have the earlier version running. Your existing reports, technicians and passwords are kept.

1. **Update the Google script.** In your sheet open **Extensions → Apps Script**, select everything in `Code.gs`, paste in the new `apps-script/Code.gs`, and click **Save**.
2. **Run setup once** (function dropdown → `setup` → **Run**). It's safe: nothing is deleted. It adds any new columns (such as **Service Location** and **Parts Used** on the Reports tab) and any new tabs (**Product Codes**, **Parts**). It won't show a new admin password.
3. **Publish the new script version:** **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The URL stays the same.
4. **Fill in Service Center Name and Distributor Code** for each technician on the Technicians tab, if you haven't already.
5. **Delete the old "Location / Customer" column** (if it's still there) on the Reports tab (right-click the column header → Delete column). The app no longer uses it, and deleting it removes any customer details collected before.
6. **Upload the new app files to GitHub, but NOT `config.js`.** Your `config.js` on GitHub holds your script URL; the one in this zip is blank, and uploading it would switch the app back to demo mode. Files to upload: `index.html`, `app.js`, `admin.js`, `styles.css`, `models.js`, `sw.js`, `parts-seed.csv`, `README.md` and the `icons` folder. If you upload `config.js` by mistake, just paste your URL back in.
7. Open the app and refresh it (on phones, close and reopen it). Technicians get the new version automatically the next time they open it online.

Older reports (e.g. "Yamaha U1") convert normally, because the "Yamaha" prefix is ignored. Before downloading, the work-system file warns you about any report it can't convert, such as a model that isn't in the list or a free-typed finish. Fix those with a row on the Product Codes tab.
