# The config page at /admin: saved settings in KV, behind Cloudflare Access.
# The countdown itself stays public; only /admin (the page and its API) needs a login.

# Saved config and the uploaded background image. `just infra` copies the id into wrangler.toml.
resource "cloudflare_workers_kv_namespace" "config" {
  account_id = local.cloudflare_account_id
  title      = "countdown-config"
}

# The Kyetek Auth0 tenant's identity provider. The homelab repo (infra/dns/mealie.tf) owns it;
# this only looks it up.
data "cloudflare_zero_trust_access_identity_provider" "auth0" {
  account_id = local.cloudflare_account_id
  name       = var.access_idp_name
}

resource "cloudflare_zero_trust_access_application" "admin" {
  zone_id                   = data.cloudflare_zone.kye_dev.id
  name                      = "Countdown admin"
  domain                    = "${var.domain_name}/admin" # covers /admin and everything under it
  type                      = "self_hosted"
  session_duration          = "720h"
  allowed_idps              = [data.cloudflare_zero_trust_access_identity_provider.auth0.id]
  auto_redirect_to_identity = true # straight to Auth0, no Cloudflare login picker
}

# The Auth0 tenant is shared with other apps, so "anyone who can log in" is not enough.
resource "cloudflare_zero_trust_access_policy" "admin_allow" {
  zone_id        = data.cloudflare_zone.kye_dev.id
  application_id = cloudflare_zero_trust_access_application.admin.id
  name           = "Allow listed emails via Kyetek Auth0"
  decision       = "allow"
  precedence     = 1

  include {
    email = var.admin_emails
  }
  require {
    login_method = [data.cloudflare_zero_trust_access_identity_provider.auth0.id]
  }
}

# Access only guards countdown.kye.dev. The Pages function checks Access's token itself
# (functions/admin/_middleware.js), so countdown-*.pages.dev/admin can't skip the login.
output "kv_namespace_id" {
  value = cloudflare_workers_kv_namespace.config.id
}

output "access_aud" {
  value = cloudflare_zero_trust_access_application.admin.aud
}

output "access_team_domain" {
  value = var.access_team_domain
}
