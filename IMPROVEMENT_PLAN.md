# GEXZORA — End-to-end check and improvement plan

Checked on 16 Dec 2026 against the local dev server (desktop 1280px and mobile 375px).
No code was changed. This file lists security holes, so keep it out of a public repository.

## What works

- All main pages load (home, classic, state, orderflow, radar, glimpz/monitor, indicators, docs, login, billing, admin). `/terminal` redirects to `/classic`. Unknown URLs give 404.
- TypeScript check passes. No console errors seen.
- Classic Simple view and the Glimpz plain-language cards are easy to follow on desktop.

## P0 — Fix before taking any money

| # | Problem | Fix |
|---|---|---|
| 1 | Admin passcode is still `admin123`, and the admin page fills it in by itself. Any visitor to `/admin` gets in. | Require a strong `ADMIN_SECRET`, remove the default and the prefill. Later: admin role login. |
| 2 | Login page shows test accounts and their password, including a Pro account. | Remove the box; disable or reset the seeded accounts. |
| 3 | With no Stripe webhook secret, anyone can switch to any paid plan for free. | Remove the dev checkout outside local development. |
| 4 | Guest access is set to **Pro**, so visitors get everything without paying. | Set guest access to Free in Admin → Plans & Users. |
| 5 | The paid NT8 add-on zip, **including its `.cs` source**, is downloadable by anyone from `/downloads/`. | Move it out of `public/`, serve it only to paying users, ship without source. |
| 6 | The data feed returns **401 Unauthorized**, so the site is showing simulated prices. Badges read "Pre-market", not "Demo". | Put a valid GEXBot key in Admin; always label simulated data. |
| 7 | No Terms, Privacy, Refund or Risk Disclosure pages; no support contact. | Add them (have them reviewed). |
| 8 | Unconfirmed: whether your GEXBot plan allows showing its data to your customers. | Ask GEXBot in writing. |

## P1 — Make buying clear

- **One price list.** Today: billing $19 / $129, home "from $49", chatbot $49 web and $29–$79 indicators, NT8 Profile $55. Keep one source and read it everywhere.
- **Only show what you can deliver.** The catalog has 30 "[Placeholder]" texts. Mark unfinished products "Coming soon" with a waitlist, or hide them.
- **A real purchase path.** Indicator buttons go to web-plan billing. Needed: product checkout → account page → download + licence key + install steps.
- **Account page**: plan, renewals, cancel, downloads, forgot password, email verification.
- **Proof**: real screenshots and a short video for each product. No invented reviews or win rates.

## P2 — Easy and engaging design

- **Home, one story:** what it is → see it working → pick web or indicator → price → questions. One main button: "Try free demo".
- Headline must appear at once; today the typing effect leaves the first screen nearly empty.
- Calmer visuals: less background animation, larger text, higher contrast, fewer all-caps monospace labels.
- **One shared header** for all pages. The terminal header is cut off at 1280px.
- **Mobile:** terminal and Glimpz headers overlap, the chart toolbar is clipped, and there is no visible way to switch between platform pages. Add a bottom tab bar.
- **Names people understand:** "Z-Gamma — Levels", "D-Pulse — Strike detail", "Velocity-X — Flow speed", "Glimpz — Today's plan".
- **First-visit tour** of 3 steps, and Glimpz as the recommended starting page.
- Login shows "Checking session…" for several seconds; show the form straight away.
- The "Ask Gexzy" bubble covers content on mobile; make it smaller there.

## P3 — Admin and reliability

- Feed settings are cache 0s and refresh every 1s: risk of rate limits. Suggest 5s and 5s.
- Show a red banner in Admin when the feed key fails.
- Add confirm dialogs for delete / suspend / kick, and check each save button (not exercised in this audit).
- Finish the database setup (0 of 7 tables ready); users are stored in local JSON files.
- "Maintenance", tickers and banner controls: test each once on a staging copy.
- Before launch: production build test, hosting, HTTPS, backups, error monitoring, page titles, sitemap, social preview image.

## Suggested order

1. P0 items 1–6 (code and settings).
2. Legal pages, one price list, hide placeholders.
3. Shared header and mobile layout.
4. Home page redesign.
5. Checkout, account and licence delivery (needs your Stripe account).

## Not checked

Real payments (no Stripe keys), live data (key rejected), registration and password flows, admin save/delete actions, alert delivery, the indicator files inside NinjaTrader/ATAS, light mode, and a production build.

## Done on 16 Dec 2026 (second pass)

Left untouched on request: login and admin credentials, payment, NT8 download.

- "Sample data" banner on terminal and Glimpz when the feed is not live; feed warning in Admin.
- Terms, Privacy, Risk, Support pages (drafts) with footer links.
- Page titles, sitemap, robots, friendly 404 and error pages.
- Placeholder text hidden; unreleased products marked "Coming soon"; hard-coded chatbot prices removed.
- Bottom tab bar and fixed headers on phones and tablets; 3-step first-visit tour.
- Home headline appears at once; delete user now asks for confirmation.

Still needs you: a working GEXBot key, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SITE_URL`, review of the legal text, real screenshots and prices, Supabase tables, and every P0 item on the excluded list before launch.
Not done: home page restructure, account page, production build test.
