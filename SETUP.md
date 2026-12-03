# BARQ UAE Store – Setup Guide

React + Tailwind storefront · Google Sheet database · Google Apps Script API · customer accounts · built-in Admin panel.

```
Browser (React site + /admin)  ──►  Apps Script Web App (API)  ──►  Google Sheet (Products, Orders, Requests, Users, Settings)
                                                              └──►  Google Drive (product images)
```

**There is no separate admin password.** Everyone signs up as a normal customer. An *admin* is simply a user whose `role` is `admin`.

## 1. Run the website locally

```bash
npm install
npm run dev        # http://localhost:5173
```

With `API_URL` in `src/lib/config.js` left empty (`''`) the site runs in **demo mode** (sample products, saved in your browser only).
Demo admin: log in at `/login` with `admin@barq.ae` / `admin123` (the login page has a button that fills it in).

## 2. Connect Google Sheets (about 10 minutes)

1. Create a new Google Sheet, e.g. **"BARQ Store Database"**.
2. **Extensions ▸ Apps Script**. Delete the sample code and paste the whole of [`apps-script/Code.gs`](apps-script/Code.gs). Save (💾).
3. Reload the Google Sheet. A new menu **BARQ Store** appears.
   - **1. Create / repair sheets** → approve the permission prompts (Sheets + Drive; Drive is used for product photos). Run this again after every update of `Code.gs` – it adds any new columns.
   - **3. Add sample products** (optional).
   - **4. Check sheets (diagnose)** – shows every sheet's header row and flags anything missing or blank. Run it if login or saving ever behaves oddly; **1. Create / repair sheets** fixes what it reports.
4. In the Apps Script editor: **Deploy ▸ New deployment ▸ ⚙ Web app**
   - *Execute as:* **Me**
   - *Who has access:* **Anyone**
   - Click **Deploy** and copy the **Web app URL** (ends in `/exec`).
5. Open `src/lib/config.js` and paste the Web app URL into `API_URL` (the very first line):

   ```js
   export const API_URL = 'https://script.google.com/macros/s/XXXXXXXX/exec'
   ```
6. Restart `npm run dev` – the site now reads and writes your real Google Sheet.
7. **Make yourself the first admin:**
   1. Open the website → **Create account** (use your own email).
   2. Back in the Google Sheet: **BARQ Store ▸ 2. Make a user an admin**, type your email, OK.
      *(Or open the `Users` sheet and type `admin` in the `role` column of your row.)*
   3. Refresh the website – an **Admin panel** button appears in the header and on your account page.

> **After you edit `Code.gs` later:** Deploy ▸ *Manage deployments* ▸ ✏ ▸ Version: **New version** ▸ Deploy. The URL stays the same.

## 3. Using the Admin panel

Log in normally, then open `https://your-site/admin` (or press **Admin panel**). Non-admin accounts see "No admin access".

| Tab | What you can do |
| --- | --- |
| Dashboard | Live product count, sold-out / low stock, new orders, requests, customers, accepted quotes |
| Products | **Add**, **edit**, **duplicate**, **delete**, hide/show, mark featured, upload photos (auto-resized, saved to Drive), specs editor |
| Orders | Change status (customers see it in their tracking timeline), add a tracking note, call / WhatsApp the customer, delete. Stock is reduced when an order arrives and returned if you set it to *Cancelled* |
| Sell / Enquiries | Sell & trade-in requests: **send a quotation** (price, note, validity), see the customer's Accept / Decline, plus contact-form messages |
| Customers | All accounts with order counts. **Make admin / Remove admin**, reset a customer's password (gives a temporary one), delete an account |
| Settings | Phone, WhatsApp, address, hours, social links, delivery fee, free-delivery limit, announcement bar |

Safeguards: you cannot remove your own admin access, remove the last admin, or delete an admin account (demote first).

You can also edit the Google Sheet directly (keep row 1 headers). In the `images` column paste links separated by new lines – normal Google Drive "share" links are converted automatically.

## 4. Customer accounts, tracking & quotations

- `/login` – log in or create an account (email or phone + password). `/account` – orders, sell quotations, profile, change password.
- Orders and sell requests made while logged in are linked to the account and tracked live (`New → Confirmed → Out for delivery / Ready for pickup → Delivered`).
- `/track` – guests can look up an order or request with the reference (e.g. `BQ-123456`) and the phone number used.
- Sell quotation flow: customer submits a request → admin sends a quote → customer accepts or declines in their account (quotes expire after the chosen number of days).
- No email service is used. If a customer forgets their password they message you on WhatsApp and you reset it in **Admin ▸ Customers**.

## 5. Deploy the website

```bash
npm run build      # creates /dist
```

Upload `dist/` to Netlify, Vercel, Cloudflare Pages or any static host. The Web app URL is already inside `src/lib/config.js`, so no environment variables are needed. `public/_redirects` (Netlify/Cloudflare) and `vercel.json` already make `/admin`, `/shop`, `/account` etc. work on refresh.

## 6. Security notes

- Orders are re-priced on the server from the Products sheet – customers cannot change prices from the browser.
- There is no admin password to leak. Admin rights come only from the `role` column of the Users sheet, and the server **re-checks the role on every admin request** – hiding a button in the browser is not what protects the data.
- Customer passwords are stored salted + hashed (never in plain text). Login sessions are signed tokens valid 30 days; repeated wrong passwords are rate-limited.
- Anyone who can edit the Google Sheet can make themselves admin – keep the Sheet and Apps Script editor private.
- Login sessions are tied to the current password: changing or resetting a password signs that account out everywhere else.
- Public forms have a honeypot field and a short per-phone cooldown against spam.

## 7. Sheet columns (reference)

**Products:** id · name · brand · category · condition · storage · color · price · oldPrice · stock · badge · warranty · description · images · specs · featured · active · createdAt · updatedAt
- `specs` – one per line: `Chip: A17 Pro`
- `featured` / `active` – TRUE / FALSE (empty `active` = live)

**Orders:** id · createdAt · status · name · phone · email · method · emirate · address · notes · items (JSON) · subtotal · delivery · total · payment · userId · history · trackingNote

**Requests:** id · createdAt · status · type · name · phone · device · storage · condition · battery · expected · message · userId · quoteAmount · quoteNote · quoteExpires · quotedAt · response · history

**Users:** id · createdAt · name · email · phone · address · emirate · role · salt · passHash
- `role` – `admin` or empty / `user`. Never edit `salt` / `passHash` by hand.

**Settings:** key · value
