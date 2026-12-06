# DawaSetu Public demo (with DawaSetu Partner)

**Open `index.html` in Chrome** (double-click). The map needs internet; everything else works offline.

Three views, switch with the tabs at the top:

| View | Address | What it shows |
|---|---|---|
| Citizen app | `index.html?view=citizen` | Medicine search, Powai/Andheri East map of verified pharmacies with In stock / Low / Out, verified badge, Jan Aushadhi price comparison, emergency banner (try "adrenaline"), mock ABHA sign-in with DPDP consent, reservation with pickup code |
| DawaSetu Partner | `index.html?view=partner` | Pharmacy dashboard: incoming reservations (Accept / Can't fulfil / Collected), one-tap stock status, "Mark all checked", verification checklist (licence, HPR, HFR, GST, visit), plan, local demand |
| Side by side | `index.html?view=showcase` | Phone and pharmacy dashboard together, synced live. Best for pitching |

**Demo script (2 minutes, side by side):**
1. On the phone, tap **Azithromycin**. Point out the verified badges, freshness ("Updated 12 min ago"), the cheaper generic, "prescription needed".
2. Tap **Reserve** on a green pharmacy. Sign in with ABHA: Send OTP → "fill 123456" → Verify → tick consent → Allow.
3. Reserve. On the dashboard, pick that pharmacy in the top-right list if needed, and click **Accept**. The phone flips to "Ready for pickup".
4. On the dashboard, set a medicine to **Out**: the phone map turns that pin red.
5. "Reset demo" (Partner tab) clears everything.

**Data honesty:** every pharmacy, pharmacist, ID (HFR, HPR, ABHA, licence, GST), stock level and price is synthetic. Neighbourhood locations are approximate. No real ABDM call is made. Map © OpenStreetMap contributors.

Built 6 Dec 2026. Plain HTML, CSS and JavaScript; Leaflet 1.9.4 from unpkg (with integrity check). Brand: `..\Brand`.
