// GET /api/background?v=<version> (public): a background image uploaded from /admin.
import { BACKGROUND_PREFIX } from '../../lib/config.js'

export async function onRequestGet({ request, env }) {
  const version = new URL(request.url).searchParams.get('v') ?? ''
  if (!/^[a-z0-9]{1,40}$/.test(version)) {
    return new Response('Not found', { status: 404 })
  }

  const { value, metadata } = await env.CONFIG.getWithMetadata(
    BACKGROUND_PREFIX + version,
    'stream',
  )
  if (!value) return new Response('Not found', { status: 404 })

  return new Response(value, {
    headers: {
      'Content-Type': metadata?.type ?? 'image/jpeg',
      // Each upload gets a new version, so a URL's image never changes.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
