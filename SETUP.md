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
   - **1. Create / repair sheets** → approve the permission prompts (Sheets + Drive; Drive is used for product photos). Run this again after every update of `Code.gs` – it adds any new columns (this release adds `nameAr`, `descriptionAr`, `extra`, `images`, `handover`, `location`, `category`).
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
   3. Refresh and log in – admin accounts go straight to the Admin panel (`/admin`). Admins cannot browse the shop, order or sell; use a separate customer account to test the storefront.

> **After you edit `Code.gs` later:** Deploy ▸ *Manage deployments* ▸ ✏ ▸ Version: **New version** ▸ Deploy. The URL stays the same.

## 3. Using the Admin panel

Log in with an admin account – you land on `https://your-site/admin` automatically (admins only ever see the panel, never the shop). Non-admin accounts see "No admin access".

| Tab | What you can do |
| --- | --- |
| Dashboard | Live product count, sold-out / low stock, new orders, requests, customers, accepted quotes |
| Products | **Add**, **edit**, **duplicate**, **delete**, hide/show, mark featured, upload photos (auto-resized, saved to Drive), specs editor |
| Orders | Change status (customers see it in their tracking timeline), add a tracking note, call / WhatsApp the customer, delete. Stock is reduced when an order arrives and returned if you set it to *Cancelled* |
| Sell / Enquiries | Sell requests (with the customer's photos and answers): **send an estimate** (price, note, validity). The customer then visits your shop with the device – selling is in-shop only. Plus contact-form messages |
| Website | **Banners & offers**, **Texts** (every heading/button, English + Arabic), **Forms** (Order / Sell / Contact: add, remove, reorder, rename, make required or optional, choose field type), **Home visits** (add / delete the cities and the time slots customers can pick, and how many days ahead they can book – with no cities the home-visit option is hidden), **Theme** (colour presets), **FAQs** |
| Customers | All accounts with order counts. **Make admin / Remove admin**, reset a customer's password (gives a temporary one), delete an account |
| Settings | Phone, WhatsApp, address, hours, social links, delivery fee, free-delivery limit, announcement bar (plus Arabic versions of each text) |

Safeguards: you cannot remove your own admin access, remove the last admin, or delete an admin account (demote first).

You can also edit the Google Sheet directly (keep row 1 headers). In the `images` column paste links separated by new lines – normal Google Drive "share" links are converted automatically.

## 4. Customer accounts, tracking & quotations

- `/login` – log in or create an account (email or phone + password). `/account` – orders, sell quotations, profile, change password.
- Orders and sell requests are linked to the account and tracked live (`New → Confirmed → Out for delivery / Ready for pickup → Delivered`).
- `/track` – guests can look up an order or request with the reference (e.g. `BQ-123456`) and the phone number used.
- Two kinds of visitor: **guest** (can browse the shop, read everything, use the contact form and track an older order with reference + phone) and **logged-in customer** (the only one who can place an **order** or send a **sell / trade-in request**). Guests who try are asked to log in or create an account first. This is enforced on the server too, so it cannot be bypassed from the browser.
- Sell flow: customer logs in and fills the sell form – first choosing **What are you selling?** (Mobile phone, Tablet / iPad, Laptop, Gaming console (PS / Xbox), Smart watch, Other – each category has its **own form**, e.g. laptops ask for processor and RAM, consoles for edition and controllers; in Admin ▸ Website ▸ Forms ▸ *Sell / trade-in forms* you can edit every category's questions and **add, rename, reorder or delete categories**) – with device photos → admin sends an estimate → the customer sees it and chooses **Visit me at home** (our team comes to the door, inspects the device and pays by its physical condition – the customer enters city, street, address, plot / building no., floor, and picks a **visit day** and **time slot**) or **I'll visit the shop** (shop address, hours and phone are shown), or *Not interested*. Nothing is shipped or paid online. In **Admin ▸ Sell / Enquiries** the accepted request shows *Home visit* with the full address and a Google Maps button, or *Customer will visit the shop*. The home-visit box also shows the chosen day and time slot.
- **Arabic / English:** the header switch flips the whole site (RTL for Arabic). Type Arabic names/descriptions per product in **Admin ▸ Products**, Arabic site texts in **Admin ▸ Website ▸ Texts**, Arabic contact details in **Settings**. Anything left blank shows in English.
- **Spec filters:** the Shop page can filter by battery (mAh), camera (MP), video (4K/8K…) and RAM, read from each product's `specs` lines (e.g. `Battery: 4422 mAh`, `Camera: 48MP`, `Video: 4K`, `RAM: 8GB`).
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

**Products:** id · name · nameAr · brand · category · condition · storage · color · price · oldPrice · stock · badge · warranty · description · descriptionAr · images · specs · featured · active · createdAt · updatedAt
- `specs` – one per line: `Chip: A17 Pro`
- `featured` / `active` – TRUE / FALSE (empty `active` = live)

**Orders:** id · createdAt · status · name · phone · email · method · emirate · address · notes · items (JSON) · subtotal · delivery · total · payment · userId · history · trackingNote · extra

**Requests:** id · createdAt · status · type · name · phone · device · storage · condition · battery · expected · message · userId · quoteAmount · quoteNote · quoteExpires · quotedAt · response · history · images · extra · handover (`home` / `shop`) · location (JSON) · category

**Users:** id · createdAt · name · email · phone · address · emirate · role · salt · passHash
- `role` – `admin` or empty / `user`. Never edit `salt` / `passHash` by hand.

**Settings:** key · value (includes `siteConfig` – the JSON saved by Admin ▸ Website, and Arabic keys such as `taglineAr`)
