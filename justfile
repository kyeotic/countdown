# Preview the page locally at http://localhost:3000
dev:
    npx wrangler pages dev public --port 3000

# Upload public/ to the Cloudflare Pages project. Run after every change.
deploy:
    npx wrangler pages deploy public --project-name countdown --branch main

# Pages project, custom domain + DNS record via Terraform. One-time setup (before the first deploy); rerun only if infra/ changes.
infra:
    ./infra/deploy
