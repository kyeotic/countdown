#-------------------------------------------
# Required variables (do not add defaults here!)
#-------------------------------------------

#-------------------------------------------
# Configurable variables
#-------------------------------------------
variable "cloudflare_account_name" {
  default = "tim@kye.dev"
}

variable "region" {
  default = "us-west-2"
}

variable "project_name" {
  default = "countdown"
}

variable "domain_name" {
  default = "countdown.kye.dev"
}

variable "zone_name" {
  default = "kye.dev"
}

variable "admin_emails" {
  description = "Who may open the /admin config page (Cloudflare Access allow list)"
  type        = list(string)
  default     = ["tim@kye.dev"]
}

variable "access_idp_name" {
  description = "Name of the existing Cloudflare Access identity provider for the Kyetek Auth0 tenant"
  default     = "Auth0"
}

variable "access_team_domain" {
  description = "The Cloudflare Zero Trust team domain (issuer of Access's tokens)"
  default     = "kyeotek.cloudflareaccess.com"
}
