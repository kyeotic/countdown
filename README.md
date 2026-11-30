# countdown

A single page that shows a countdown timer over a background image, served from
Cloudflare Pages at countdown.kye.dev. There's no build step: `public/` is
deployed as is, plus a few Pages Functions in `functions/` for the config page.

## Changing the countdown

Open **https://countdown.kye.dev/admin** and sign in. You can change the phrase,
the date and time, the message shown at the end, where the timer sits, and the
background photo. Saving takes effect right away, with no deploy.

The countdown itself stays public. Only `/admin` needs a login: Cloudflare Access
sends you to the Kyetek Auth0 tenant, and only the emails in `admin_emails`
(`infra/vars.tf`) get in.

## Defaults

`public/config.js` holds the defaults. Anything saved from `/admin` overrides them
field by field, and "Reset everything to the defaults" on that page brings them
back. Changing `config.js` needs a `just deploy`.

A deploy never touches what you saved in `/admin`: it lives in KV, not in the
repo. Since `/admin` saves every field, edits to `config.js` don't show while a
saved config exists. They only show for fields the saved config doesn't have, or
after a reset.

The saved config carries a `version` (`CONFIG_VERSION` in `lib/config.js`). To
add, rename or drop a field: bump `CONFIG_VERSION`, add a migration from the old
version to `MIGRATIONS` (e.g. fill in the new field), and update
`validateConfig` and the `/admin` form. After the deploy, the old saved config is
upgraded every time it's read, so it keeps working, and the next save stores the
new version. A saved config from a newer version than the deployed code (after a
rollback) is ignored, and the page shows the defaults until you save again.

The fields in `config.js`:

- `target`: when the countdown ends. Leave off the UTC offset
  (`'2027-01-01T00:00:00'`) to mean that time in each viewer's own time zone, or
  include one (`'2027-01-01T00:00:00-08:00'`) to mean one fixed moment for everyone.
- `phrase`: what you're counting down to, shown above the timer.
- `doneMessage`: shown once the target is reached.
- `background`: the background image file.
- `position`: where the timer sits (`'top'`, `'center'` or `'bottom'`), so it
  doesn't cover the important part of the photo.

## Changing the background

Upload one from `/admin`. It's scaled down to 2000px on the long side in your
browser, then stored in KV. To change the default instead, replace
`public/cover.jpg`, or add a new image and point `background` in `config.js` at
it. A portrait (phone-shaped) photo works best.

- **Portrait screens (phones):** the image fills the screen and is cropped to fit.
- **Landscape screens (desktops):** the whole image is shown at full height in
  the middle, and a blurred copy fills the space on each side.

## Commands

Uses [just](https://github.com/casey/just). Run `npm install` once first.

```sh
just dev     # local preview at http://localhost:3000 (/admin with no login, local KV)
just deploy  # upload public/ and functions/ to the Cloudflare Pages project "countdown"
just infra   # terraform: Pages project, domain, DNS, KV, Access (needs AWS + .env)
```

`just infra` is setup: it creates the Pages project, the custom domain, the DNS
record, the KV namespace for saved config and the Cloudflare Access app for
`/admin`, then writes the KV id and the Access app's AUD tag into
`wrangler.toml` (commit that). Run it before the first `just deploy`, and again
only if `infra/` changes. `just deploy` refuses to run while `wrangler.toml`
still has its `run-just-infra` placeholders.

The Cloudflare API token needs Pages, DNS, Workers KV Storage and Access: Apps
and Policies (edit) permissions.

## How the login works

- `infra/admin.tf` adds a Cloudflare Access app on `countdown.kye.dev/admin`. It
  uses the existing "Auth0" identity provider (the Kyetek tenant, owned by the
  homelab repo's Terraform) and allows only `admin_emails`.
- Access only guards the custom domain, not `countdown-*.pages.dev`. So
  `functions/admin/_middleware.js` also checks Access's signed token on every
  `/admin` request: it must be from the `kyeotek` team, for this app's AUD tag,
  and not expired. Without that token, `/admin` returns 401 on every hostname.
- `just dev` sets `LOCAL_DEV=1`, which skips the check on localhost only.
