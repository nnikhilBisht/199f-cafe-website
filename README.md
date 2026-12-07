<div align="center">

# 199°F Cafe

**199°F Cafe, Solan — a modern cafe website featuring an interactive menu, food gallery, ordering requests and table reservations.**

### [Visit the website →](https://nnikhilbisht.github.io/199f-cafe-website/)

![HTML5](https://img.shields.io/badge/HTML5-e34f26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572b6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?logo=javascript&logoColor=black)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![GSAP](https://img.shields.io/badge/GSAP-3.12-88ce02?logo=greensock&logoColor=white)
![Lenis](https://img.shields.io/badge/Lenis-1.1-8079ff)
[![Site checks](https://github.com/nnikhilBisht/199f-cafe-website/actions/workflows/site-checks.yml/badge.svg)](https://github.com/nnikhilBisht/199f-cafe-website/actions/workflows/site-checks.yml)

</div>

## Website preview

![199°F Cafe home page](docs/screenshots/home.webp)

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/home-mobile.webp" alt="Home page on a phone"></td>
    <td width="33%"><img src="docs/screenshots/menu-mobile.webp" alt="Menu page on a phone"></td>
    <td width="33%"><img src="docs/screenshots/basket-mobile.webp" alt="Order basket on a phone"></td>
  </tr>
  <tr>
    <td align="center">Home</td>
    <td align="center">Full menu</td>
    <td align="center">Order basket</td>
  </tr>
</table>

<details>
<summary><b>More screenshots</b></summary>

| | |
| --- | --- |
| ![3D photo gallery](docs/screenshots/showcase.webp) | ![Menu on the home page](docs/screenshots/food.webp) |
| 3D photo gallery | Menu on the home page |
| ![The room](docs/screenshots/room.webp) | ![Find us](docs/screenshots/find.webp) |
| The room | Find us |
| ![Menu page cover](docs/screenshots/menu-cover.webp) | ![Menu page](docs/screenshots/menu.webp) |
| Menu page cover | Menu page |

</details>

## Features

- **Home page:** an opening animation, a 3D photo gallery that moves as you scroll, a Highlights rail, and sections on the cafe, the room and guest reviews.
- **Interactive menu:** 58 dishes in six categories, with prices, descriptions and dish photos, on the home page and on a full menu page.
- **Search and filters:** search across the full menu, and filter dishes by price.
- **Basket and WhatsApp orders:** add dishes from any page, choose dine-in or takeaway, and send the order to the cafe on WhatsApp.
- **Table reservations:** pick a date, a time within opening hours, the number of guests and seating, then send the request on WhatsApp.
- **Location and contact:** address, opening hours with a live *Open now* status, a map, directions with photos, and a call button.
- **Mobile-friendly:** a full-screen phone menu, large touch targets and layouts for every screen size. Reduced-motion settings are respected.

## Technology stack

| | |
| --- | --- |
| Pages | HTML5, CSS3, JavaScript |
| Menu page | React 19 |
| Animation | GSAP 3.12 with ScrollTrigger, Lenis smooth scrolling |
| Fonts | Montserrat and Instrument Serif (Google Fonts) |
| Integrations | WhatsApp, Google Maps, Zomato |
| Hosting | GitHub Pages, with GitHub Actions checks |

## Project structure

```
199f-cafe-website/
├── index.html        Home page
├── menu.html         Full menu
├── 404.html          Page not found
├── assets/           Scripts and styles
├── photos/           Cafe, dish and Solan photos
├── brand/            Favicon
├── scripts/          Site checks
└── docs/             Design, architecture, wireframes, screenshots
```

## Run locally

The site is served under `/199f-cafe-website/`, as on GitHub Pages. From the folder that contains the repository:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/199f-cafe-website/

## Licence

The source code is released under the [MIT licence](LICENSE). It does not cover the photos, the 199°F Cafe name, or third-party libraries and fonts.

## Author

[nnikhilBisht](https://github.com/nnikhilBisht)
