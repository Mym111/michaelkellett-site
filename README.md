# michaelkellett-site
Portfolio site

## After changing a style or script

Run `python3 scripts/stamp.py` before committing anything in `assets/`. It gives every style and script address a version made from the file's contents. Browsers keep these files for four hours, so without it a returning visitor can get a new page with old styles.

## Home page

`index.html` with `assets/tiles.css` (base cards and tape) and `assets/pages.css` (page types, bookmark and pencil links). Paintings in `assets/art/` are public domain, from The Metropolitan Museum of Art.

Other pages in the same style load `assets/tiles.css`, `assets/pages.css` and then `assets/sub.css` (layout and tool lists). `tools.html`, `services.html` and `links/` use the papers; `contact.html`, `ai.html`, `privacy.html` and `terms.html` load only `sub.css`, for the colours, tape and buttons. The individual tool pages load `assets/tool-look.css` last, for the same colours, paper and tape. The résumé PDF and `og.jpg` are rendered from templates that are not in this repo; when `og.jpg` changes, raise the `?v=` number in the pages' meta tags so link previews refresh.

The header tabs are written into each page: parts of the home page first (Demo, Writing, Résumé), a gap, then pages of their own (Tools, Services, Contact). Mark the current one with `class="on"`. The gap and phone sizes are in `pages.css`, `sub.css` and `tool-look.css`; on the home page a small script keeps the tabs in view and lifts the one being read.

## Drift

`drift.html` (/drift) is a hidden, ambient version of the Ascending Ridge: a ten-minute day on a loop. The tiny "drift" link under the painting opens it full screen in an iframe over the home page. It is marked noindex and left out of the sitemap on purpose. The code is in `assets/drift/`: `drift.js` (scene, weather, controls), `dragon.js` (the visitor), `figures.js` (constellations; add one by adding a list of lines) and `music.js` (live Web Audio, no sound files). To check it: `?weather=snow`, `?at=22.5` (hour to start at) and `?dragon` (comes after a few seconds).

## Lookout

`lookout.html` (/lookout) shows headlines that travel along the mountains, a live news channel, and the Drift landscape behind them. Active shows all three; Drift leaves out the video; Wander takes turns between Drift and Forecast (the timings are in `wander()` and `view()` in `app.js`; it waits while you're using the page); Forecast turns the mountains into Stratford's next 8 hours (one point per hour, Open-Meteo only) or next 3, 7 or 10 days (each high a peak, each night's low the valley after it; Open-Meteo, or Environment Canada's week when that can't be reached). It is marked noindex and left out of the sitemap on purpose. Two quiet links lead to it: the tiny peak with a flag at the very bottom of the home page, and the dragon on the 404 page. There are three moods, News, Local and Fun, each with its own stories and live channels (the channels are `MOODS` in `feed.js`, the feeds are `MOODS` in the function; to add a mood, give it an entry in both, a stop on the mood slider in `app.js` and its name in `FEEL` there). News is world news mixed with Google's trending searches (U.S., Canada, U.K.); Local opens with today's Stratford forecast and any warnings, then Stratford and region stories; both share their channels, including the Stratford radar; Fun has videos that play in place, and box office news (Reddit closed its public feeds in November 2026, so it can't be a source); Gaming and Chess play whichever Twitch or YouTube channel on their list is live. New stories load by themselves every ten minutes, so there is no Refresh button. Stories come from `functions/api/lookout.js`, which reads public news feeds (the list is at the top of that file), keeps each headline with the feed's own short description, picture and link, and finds the channels' current stream ids. It is made for desktop screens. The clock and forecast are for Stratford, from Open-Meteo. One thing is heard at a time (Live video, the Drift music, or Lofi Girl); changing channel while music plays only changes the picture. TVs, tablets and phones get one player at a time, the channel or Lofi Girl, because many can't play two videos at once (`ONE` in `app.js`; `?tv=1` and `?tv=0` force it on and off). They also get a lighter landscape (`LITE` in `scene.js`: 720p, about 15 frames a second, nearly still while a video loads). If a browser stops a video when its sound is turned on, it carries on silently with a note. `?check` lists what the players report, for screens without developer tools. Phones, tablets and very small windows get a short “made for a desktop screen” note first, with a way past it. Pause stops all movement in the scene. One volume control covers all of it; M mutes. In Active the sky is the real one right now; in Drift a day passes in ten minutes. Open `/api/lookout?mood=fun&check` to see how each source is doing. The code is in `assets/lookout/`: `feed.js` (the channels, and back-up stories for when the feeds can't be reached), `art.js` (drawings for when a picture can't load), `app.js` (the three frames), `forecast.js` (the Forecast landscape), `radar.js` (the Stratford radar channel: Environment Canada's GeoMet radar, fetched by `functions/api/radar.js`, over a small map; if you move the map, change the box in both; its licence asks for the credit line), `sliders.js` (the four sliders in the header, each a normal range input under a small drawing), and `scene.js` and `music.js` (changed copies of the Drift ones). It borrows `dragon.js` and `figures.js` from `assets/drift/`. “Canada right now” has a fixed stream id in `feed.js`, so it needs a new one if that stream restarts.

## Story

`story.html` (/story) is an animated slide show for people who would rather watch than read: eight slides, moved along by a click, swipe or arrow key. Two "Open my story" links lead to it: words on the photo opening, and on the introduction page the sketchbook itself, lying on the paper. A click there picks the book up without leaving the page (`assets/story/open.js` loads /story in a clear frame that starts where the little book lies), and closing it puts it back. The little book is a photograph of the cover, `assets/story/cover/book-wide.webp` and `book-tall.webp`, so take it again if the cover changes. The words are in `story.html`. The pictures are in `assets/story/scenes.js`, each one a small flat drawing; `assets/story/story.js` redraws them live in pastel strokes (WebGL 2) and flies the same strokes from one picture to the next. It borrows the dragon and the d20 from `assets/drift/`. It opens and closes like a sketchbook: the page is the window, and the cover (in `story.css`) swings on its left edge. Leaving or finishing shuts it and goes to the home page; other links go straight there. To check one picture (this skips the cover): `?scene=4`, or `?scene=4&at=6` to hold it still at six seconds.

## Addresses

Cloudflare Pages serves `tools.html` at /tools and redirects the `.html` address, so links and canonical tags leave `.html` off. `404.html` is shown for addresses that don't exist. When you add a page, add it to `sitemap.xml`. `dungeon.html`, `drift.html` and `lookout.html` are left out on purpose.

## Services

`services.html` is the page for small-business leads: what I can fix, working examples, how it works, and a starter email. No libraries. The contact form (also on `contact.html`, served at /contact; shared code in `assets/contact.css` and `assets/contact.js`) posts to `functions/api/contact.js`, which checks Cloudflare Turnstile and sends the message with Cloudflare Email Sending. The settings it needs are listed at the top of that file; until they are all set, the page shows an email button instead.

## AI introduction

`ai.html` (served at /ai) is a ten-minute practice run for people new to AI, with a printable reading version and the coaching contact form. It is all scripted in `assets/ai-course.js`: no AI is called and nothing is saved. Check the links at the last stop now and then.

## Privacy and terms

`privacy.html` (/privacy) and `terms.html` (/terms) describe what the site really does with data, and share the look of `contact.html`. If you add a form, a tool that saves something, a cookie, or a new outside service (a CDN, font, embed or API), update `privacy.html` and the date at its top. Every tool page also has a one-line `.asis` note under its privacy box. The weather on the home page needs its "Weather data by Open-Meteo.com" link, because the licence asks for it.

## Free tools

`tools.html` lists every tool. All of them run in the visitor's browser; no files are uploaded.

| Page | What it does | Libraries (loaded from jsDelivr / cdnjs) |
|---|---|---|
| preview.html | Spreadsheet to report demo | SheetJS |
| query.html | SQL on your own files | DuckDB-WASM, SheetJS |
| convert.html | CSV / Excel / JSON / PDF converter | SheetJS, jsPDF |
| json.html | JSON formatter and validator | none |
| pdf.html | Merge, split, reorder PDFs; images to PDF (`pdf.html#images`) | pdf-lib, PDF.js, fflate, heic2any |
| image.html | Compress, resize, convert images (HEIC to JPG) | heic2any, fflate |
| bg.html | Background remover | @imgly/background-removal (AGPL-3.0; model files from IMG.LY's CDN) |
| qr.html | QR code generator | qrcode-generator |
| text.html | Word and character counter | none |
| inventory.html | Stock and inventory tracker: stock over time, low-stock flags, reorder list. Sample store or your own data, saved in the browser (localStorage). The sums live in `assets/stock.js` | SheetJS |

New tool pages share `assets/tool.css` and `assets/tool.js`.

Each tool page ends with a short how-to (`<section class="how">`, styled in `assets/tool-look.css`): steps, a few common questions and related tools, in plain HTML so search engines can read it. Its title names the job people search for. If a tool changes, update its how-to too.

The Excel templates in `downloads/` each have a page, `gl-po-reconciliation.html` and `monthly-budget-planner.html`, with the steps and a picture of the dashboard (`assets/templates/`). Link to the page rather than the file, because the page is what shows up in search.

## Demos

| Page | What it does |
|---|---|
| preview.html | Spreadsheet to report (analytics demo) |
| shop.html | Shop builder: edit a sample store's name, products, prices and colours and watch it update live. No libraries; share links put the shop's text in the URL hash, photos stay in the browser. |
