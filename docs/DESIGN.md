# Design decisions

## Site structure

| Page | Where it is on the site |
| --- | --- |
| Home | `index.html`: opening animation, hero, 3D photo showcase |
| The cafe | `index.html#about` ("The cafe") and `#room` ("The room"), with the Solan photo band |
| Menu | `index.html#menu` (58 dishes in tabs), `#signatures` (Highlights) and the full menu page `menu.html` |
| Contact | `index.html#reviews`, `#find` ("Find us": address, hours, map, phone), `#book` (table request) and the footer |
| Other pages | `404.html` (page not found), the order basket on both pages |

The home page is one long page because most visitors arrive on a phone and scroll; each section has its own link in the navigation. The full menu has its own page because it is long and people share or bookmark it.

## Visual style

- **Dark theme** (black `#000`, surfaces `#0a0a0a` / `#111`) with cream text `#f7f6f1`, so the photos of the room and the food carry the colour.
- **One accent colour,** violet `#8079ff`, for buttons, focus rings and active tabs, and a violet-to-coral gradient (`#8079ff` → `#ff8a5b`) on a few italic words.
- **Type:** Montserrat for headings and text, Instrument Serif italic for accent words (Google Fonts).
- **Shapes:** pill-shaped buttons, rounded cards (22 px) and photos (14 px).
- **Name, not logo:** "199°F Cafe" is set in plain type. The tab icon is the text "199°" on black.

## Interaction and motion

| Element | Decision |
| --- | --- |
| Opening animation | A dial counts from 0°F to 199°F, steam rises, the screen opens. It plays once per browser tab, can be skipped, and is skipped with "reduce motion" |
| 3D photo showcase | Photos fly toward the viewer as the page scrolls, to show the room and food in a memorable way |
| Highlights rail | Cards slide sideways while the section is pinned |
| Menu tabs | Work with mouse, touch and arrow keys |
| Order basket | A **+** on every dish; the basket is shared between both pages and sent on WhatsApp |
| Table request | Checks the input in the browser, offers only times when the cafe is open, then opens WhatsApp with the request |
| Cursor | A ring-and-dot cursor only on devices with a mouse |

## Content rules

- Only dishes on the cafe's menu carry a price or an order button.
- No blanket dietary claim about the cafe as a whole, no claim that tables are confirmed, or anything else the public listings do not show.
- Reviews are short quotes from public Google reviews, with the reviewer's name as shown on Google.

## Responsive design

- Designed for phones first; tested at 360, 390, 768, 1280 and 1440 px wide.
- On phones the navigation becomes a full-screen menu, the menu tabs scroll sideways, the showcase stacks, and buttons are full-width.
- No sideways scrolling at any tested width.

## Accessibility

- Semantic headings and landmarks, a "skip to content" link, ARIA tabs for the menu.
- Visible focus rings, alt text on every image, form errors read out by screen readers (`aria-live`).
- "Reduce motion" turns off the animations; without JavaScript every section is still shown.
