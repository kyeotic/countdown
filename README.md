# countdown

A single static page that shows a countdown timer over a background image.
It's served from Cloudflare Pages at countdown.kye.dev. There's no build step:
everything in `public/` is deployed as is.

## Changing the countdown

Edit `public/config.js`:

- `target`: when the countdown ends. Leave off the UTC offset
  (`'2027-01-01T00:00:00'`) to mean that time in each viewer's own time zone, or
  include one (`'2027-01-01T00:00:00-08:00'`) to mean one fixed moment for everyone.
- `phrase`: what you're counting down to, shown above the timer.
- `doneMessage`: shown once the target is reached.
- `background`: the background image file.
- `position`: where the timer sits (`'top'`, `'center'` or `'bottom'`), so it
  doesn't cover the important part of the photo.

## Changing the background

Replace `public/cover.jpg`, or add a new image and point `background` in
`config.js` at it. A portrait (phone-shaped) photo works best. Keep it under
about 2000px on the long side so it loads quickly.

- **Portrait screens (phones):** the image fills the screen and is cropped to fit.
- **Landscape screens (desktops):** the whole image is shown at full height in
  the middle, and a blurred copy fills the space on each side.

## Commands

Uses [just](https://github.com/casey/just). Run `npm install` once first.

```sh
just dev     # local preview at http://localhost:3000
just deploy  # upload public/ to the Cloudflare Pages project "countdown"
just infra   # terraform: custom domain + DNS record (needs .env)
```

`just infra` is one-time setup: it creates the Pages project, the custom domain
and the DNS record. Run it once before the first `just deploy`, and again only
if `infra/` changes. After that, `just deploy` is all you need after changing
the page, phrase, time or photo.
