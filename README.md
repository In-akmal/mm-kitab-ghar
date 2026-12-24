# M.M. KITAAB GHAR — Dates & Dry Fruits Storefront (`mm-dryfruits`)

A clean, wireframe-faithful mobile-first swipe storefront dedicated strictly to **Dates (Ajwa, Medjool, Sukkari, Kalmi, Amber)** and **Dry Fruits (Almonds, Cashews, Pistachios, Walnuts, Raisins)** at **Old Bus Stand, Guntakal, Andhra Pradesh, India.**

## How to Open & Preview
```powershell
cd "c:\Users\akmal\Downloads\open project\mm-dryfruits"
npx --yes serve -l 8084
```
Open `http://localhost:8084`.

## How WhatsApp `BUY NOW` Notifications Work
- Tapping **BUY NOW** opens an order sheet showing the chosen item, pack size (`250g / 500g / 1kg`), quantity, pickup/delivery choice, customer name, and phone number.
- Submitting opens **WhatsApp (`9949190675`)** with the complete formatted order message ready for the customer to tap **Send**.
- Note: Sending automatic silent WhatsApp notifications in the background (without customer tapping Send in WhatsApp) requires a Meta WhatsApp Business Cloud API / Twilio webhook on a server. This static site keeps orders free and instant with zero API fees.

## Replacing Starter Product Illustrations with Real Photos
1. Take crisp square/landscape photos of your Dates and Dry Fruits (`480 × 380 px` or similar `5:4` `.webp`).
2. Save each photo into `assets/products/<id>.webp` matching the `id` in `data/products.json` (`ajwa-dates.webp`, `almonds.webp`, etc.).
3. Update `"inStock": true` / `false` in `data/products.json` whenever stock changes, and replace `[SHOP HOURS]` in `index.html`.
