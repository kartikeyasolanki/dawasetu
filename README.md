# Nuvassa · नुवासा

**No patient turned away while medicine sits next door.**

> **Showcase repository.** This is the prototype as shown at the IIM Mumbai Buildathon on 6 December 2026, and it is kept as it was. The company website is at https://nuvassa.kartikeya-k-solanki.workers.dev

Nuvassa predicts medicine stock-outs at Primary Health Centres (PHCs) and moves spare stock between nearby centres before buying more. Built for the IIM Mumbai Buildathon, 6 December 2026.

- **Live app:** https://kartikeyasolanki.github.io/dawasetu/ (laptop command centre; on a phone it opens the pharmacist app, which can be added to the home screen and works offline)
- **Showcase (laptop + iPhone side by side, live sync):** https://kartikeyasolanki.github.io/dawasetu/showcase.html

## What it does
1. Learns each medicine's seasonal pattern from 24 months of usage and forecasts the next 14 days per centre (backtest median error 4%).
2. Flags centres that will run short, and finds neighbours holding more than they need.
3. Matches the nearest donor first, sends the batch that expires first, and only to a centre that will use it in time.
4. Orders new stock only for the gap sharing can't cover, and plans van routes from the District Drug Store.
5. Simulates the next 14 days with and without the plan: patients turned away, families' out-of-pocket spend, medicine wasted.

Also: ASHA outbreak reports, monsoon cut-off planning, QR scan-to-update stock, SMS fallback, voice alerts in Hindi and Marathi, tamper-evident audit trail, e-Aushadhi integration sandbox, ROI calculator and an "Ask Nuvassa" assistant.

## Data
Palghar district, Maharashtra: the 46 PHC names and talukas are real (Maharashtra Public Health Department list); state and district boundaries are official. **Stock, usage, prices and PHC positions are synthetic or approximate demo data.**

## Layout
- `/` the web app (plain HTML, CSS and JavaScript, no build step)
- `source/engine/` Python that generates the demo data, learns seasonality and runs the backtest
- `source/worker/` the Cloudflare Worker that calls Claude for "Ask Nuvassa"; the API key is a Cloudflare secret and is never in this repository
- `print/box-labels.pdf` QR labels for the scan demo

## Team
**Kartikeya Solanki** (Founder and CEO) · Hrishikesh Shashikant Deshmukh (Co-founder, Chief of Partnerships and Government Affairs) · Keerthivasan J (Co-founder, COO) · IIM Mumbai

## Rights
© 2026 the Nuvassa founders. All rights reserved. The code is published so it can be viewed; no licence to reuse it is granted.
