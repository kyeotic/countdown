# Preview locally at http://localhost:3000 (config page at /admin, no login; saves go to a local KV)
dev:
    npx wrangler pages dev public --port 3000 --binding LOCAL_DEV=1

# Upload public/ and functions/ to the Cloudflare Pages project. Run after every code change.
deploy:
    @if grep -q run-just-infra wrangler.toml; then echo "wrangler.toml still has placeholders: run 'just infra' first" >&2; exit 1; fi
    npx wrangler pages deploy public --project-name countdown --branch main

# Terraform: Pages project, domain + DNS, config KV and the Access app for /admin; fills in wrangler.toml. Rerun only if infra/ changes.
infra:
    ./infra/deploy
