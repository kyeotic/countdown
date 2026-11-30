// Checks the token Cloudflare Access puts on every request it lets through.
//
// Access only sits in front of countdown.kye.dev/admin. The same function also answers on
// countdown-*.pages.dev, where nothing logs you in, so the function checks the token itself:
// signed by our Access team, for this app (its AUD tag), and not expired.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const KEY_ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }

// kid -> CryptoKey, per team domain. Refetched when an unknown kid shows up (Access rotates
// its keys), at most once a minute.
const keyCache = { team: null, keys: new Map(), fetchedAt: 0 }

/**
 * Returns `{ email }` for a request Access let through, or null.
 * `just dev` (wrangler pages dev) sets LOCAL_DEV=1, which skips the check on localhost only.
 */
export async function verifyAccess(request, env) {
  const url = new URL(request.url)
  if (env.LOCAL_DEV === '1' && LOCAL_HOSTS.has(url.hostname)) {
    return { email: 'local dev (no login)' }
  }

  const team = env.ACCESS_TEAM_DOMAIN
  const aud = env.ACCESS_AUD
  if (!team || !aud) return null

  const token =
    request.headers.get('Cf-Access-Jwt-Assertion') ||
    readCookie(request, 'CF_Authorization')
  if (!token) return null

  try {
    const [rawHeader, rawPayload, rawSignature, extra] = token.split('.')
    if (!rawSignature || extra !== undefined) return null

    const header = JSON.parse(decodeText(rawHeader))
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null

    const key = await signingKey(team, header.kid)
    if (!key) return null

    const signed = new TextEncoder().encode(`${rawHeader}.${rawPayload}`)
    const valid = await crypto.subtle.verify(
      KEY_ALGORITHM,
      key,
      decodeBytes(rawSignature),
      signed,
    )
    if (!valid) return null

    const claims = JSON.parse(decodeText(rawPayload))
    const now = Math.floor(Date.now() / 1000)
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud]
    if (claims.iss !== `https://${team}`) return null
    if (!audiences.includes(aud)) return null
    if (typeof claims.exp !== 'number' || claims.exp < now) return null
    if (typeof claims.nbf === 'number' && claims.nbf > now + 60) return null
    if (typeof claims.email !== 'string' || !claims.email) return null

    return { email: claims.email }
  } catch {
    return null
  }
}

async function signingKey(team, kid) {
  if (keyCache.team !== team) {
    keyCache.team = team
    keyCache.keys = new Map()
    keyCache.fetchedAt = 0
  }
  if (keyCache.keys.has(kid)) return keyCache.keys.get(kid)
  if (Date.now() - keyCache.fetchedAt < 60_000) return null

  keyCache.fetchedAt = Date.now()
  const response = await fetch(`https://${team}/cdn-cgi/access/certs`)
  if (!response.ok) return null
  const { keys = [] } = await response.json()

  const imported = new Map()
  for (const jwk of keys) {
    if (jwk.kty !== 'RSA' || !jwk.kid) continue
    const { kty, n, e } = jwk
    imported.set(
      jwk.kid,
      await crypto.subtle.importKey(
        'jwk',
        { kty, n, e },
        KEY_ALGORITHM,
        false,
        ['verify'],
      ),
    )
  }
  keyCache.keys = imported
  return imported.get(kid) ?? null
}

function readCookie(request, name) {
  const cookies = request.headers.get('Cookie') || ''
  for (const part of cookies.split(';')) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return value.join('=')
  }
  return null
}

function decodeBytes(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

function decodeText(base64url) {
  return new TextDecoder().decode(decodeBytes(base64url))
}
