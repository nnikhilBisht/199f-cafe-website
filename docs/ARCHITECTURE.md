# Architecture

199°F Cafe is a static website: HTML, CSS and JavaScript files served as they are by GitHub Pages. There is no server code, no database and no build step for the files in this repository. Everything that needs the cafe (an order or a table request) is handed to WhatsApp as a pre-written message.

```
                       ┌──────────────────────────────┐
                       │ assets/cafe.js               │
                       │ CF.info: WhatsApp number,    │
                       │ opening hours                │
                       │ CF.onMenuRender(fn): one     │
                       │ shared observer on #root     │
                       └──────────────┬───────────────┘
                 ┌────────────────────┴─────────────────────┐
     index.html (home)                               menu.html (full menu)
     home.js     scroll motion, tabs, nav, status    menu-h8fiiP4E.js  React 19 menu (prebuilt)
     booking.js  table request form → WhatsApp       menu-hero.js      cover, contents, status
     menu-order.js  shared basket → WhatsApp  ◄────► menu-order.js     same basket, filters, search
     dish-photos.js small dish photos                dish-photos.js / menu-photos.js / enhance.js
     cursor.js   ring cursor (mouse only)            cursor.js
                 └──────────── localStorage "cf-order-v1" ────┘
```

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home page. Plain HTML with all content in the markup, so every section is readable without JavaScript. |
| `menu.html` | Full menu. A prebuilt React 19 bundle renders the 58 dishes into `#root`; plain scripts add the basket, filters, search, cover and photos around it. |
| `404.html` | Not-found page. GitHub Pages serves it for any missing URL at any depth, so its links are root-relative (`/199f-cafe-website/...`). |
| `robots.txt`, `sitemap.xml` | Search engine files (2 URLs). |

## Shared core: `assets/cafe.js`

Loaded first on both pages.

- `CF.info` holds the cafe's WhatsApp number and the opening hours for each day (minutes after midnight, Sunday first). `home.js`, `booking.js`, `menu-hero.js` and `menu-order.js` all read the hours and number from here, so they are set in one place. Each script keeps a fallback copy in case `cafe.js` fails to load.
- `CF.onMenuRender(fn)` runs `fn` now and again after React changes the menu. One `MutationObserver` on `#root`, debounced to 30 ms, serves every add-on script. Before this there were four separate observers.

## Home page scripts

| Script | Job |
| --- | --- |
| `home.js` | Opening animation (once per tab, skippable, skipped with reduced motion), ribbon canvas, heading reveals, the pinned 3D photo showcase and Highlights rail (GSAP ScrollTrigger), Lenis smooth scrolling, menu tabs (ARIA tabs), phone navigation, live Open/Closed status. |
| `booking.js` | Table request form: checks name, 10-digit Indian mobile number (`^[6-9]\d{9}$`), date (today to 60 days ahead) and a time slot. Slots are every 30 minutes and end 45 minutes before closing. On submit it opens WhatsApp with the request written out. |
| `menu-order.js` | The order basket (see below). |
| `dish-photos.js` | Small photos beside ten menu rows. |
| `cursor.js` | Ring-and-dot cursor on devices with a mouse. Its animation loop stops when the ring has caught up. |

## Menu page

The menu data (58 dishes in 6 categories, names, prices, descriptions) is a JSON array inside `assets/menu-h8fiiP4E.js`, which imports React from `assets/styles-BvhGAdNn.js`. These two files are compiled output; the original React source is not in this repository. Small text changes are made directly in the compiled files, and `scripts/check_site.py` reads the JSON back to check it.

The add-on scripts (`menu-hero.js`, `menu-order.js`, `menu-photos.js`, `dish-photos.js`, `enhance.js`) attach to the rendered menu through `CF.onMenuRender`.

## Order basket: `assets/menu-order.js`

- Every **+** button adds a dish to one basket saved in `localStorage` under `cf-order-v1`, so the home page and the menu page share it, including across tabs (`storage` event).
- Saved baskets are cleaned when read: bad entries are dropped, quantities are whole numbers from 1 to 20, and prices are refreshed from the current menu. Dishes that are no longer on the menu are removed and the basket says so.
- The drawer shows quantities and a total. "Send on WhatsApp" opens `wa.me/919816584626` with the order, quantities, prices and total written out and URL-encoded. There is no payment; the message asks the cafe to confirm the order and the final bill.
- `menu.html#order` opens the drawer directly.

## Styles

| File | Scope |
| --- | --- |
| `home.css` | Home page design system. Colours, fonts and spacing are CSS variables on `:root`. |
| `menu-theme.css` | Maps the React menu onto the same variables. |
| `order.css` / `extras.css` | Basket drawer and buttons (home / menu page). |
| `touch.css` | Loaded last on both pages. On touch screens (`pointer: coarse`) every control gets a tap area of at least 44 × 44 px without moving the layout, and small labels are raised to 12 px on screens up to 1080 px wide. |

## External services

| Service | Used for | Loaded how |
| --- | --- | --- |
| GSAP 3.12.5 + ScrollTrigger | Scroll animation (home) | cdnjs |
| Lenis 1.1.13 | Smooth scrolling (home) | jsDelivr |
| Google Fonts | Montserrat, Instrument Serif | fonts.googleapis.com |
| Google Maps | Map embed and directions link | iframe and link |
| WhatsApp | Orders and table requests | `wa.me` links |
| Zomato | Delivery and pickup | link |

No analytics, cookies or tracking scripts are used. The site stores only the basket (`localStorage`) and a flag that the opening animation has played (`sessionStorage`), both in the visitor's own browser. Google Fonts, the CDNs and the Google Maps embed are requested from their own servers.

## Checks and deployment

- `scripts/check_js.sh`: `node --check` on every script in `assets/`.
- `scripts/check_site.py`: required files, menu data and prices, unique ids, alt text, every local link and asset path, and the 404 page's links.
- `.github/workflows/site-checks.yml` runs both on every push to `main` and every pull request. It only reads the code; it does not build or deploy.
- GitHub Pages publishes the `main` branch as it is (`.nojekyll` turns off Jekyll processing).
