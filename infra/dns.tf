data "cloudflare_zone" "kye_dev" {
  name = var.zone_name
}

# Direct-upload Pages project; `just deploy` (wrangler) uploads the files into it.
resource "cloudflare_pages_project" "main" {
  account_id        = local.cloudflare_account_id
  name              = var.project_name
  production_branch = "main"

  lifecycle {
    # Wrangler deploys update these; don't fight over them.
    ignore_changes = [deployment_configs]
  }
}

resource "cloudflare_pages_domain" "main" {
  account_id   = local.cloudflare_account_id
  project_name = cloudflare_pages_project.main.name
  domain       = var.domain_name
}

resource "cloudflare_record" "main" {
  zone_id = data.cloudflare_zone.kye_dev.id
  name    = var.project_name
  type    = "CNAME"
  content = cloudflare_pages_project.main.subdomain
  proxied = true
}
