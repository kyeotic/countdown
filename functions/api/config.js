// GET /api/config (public): a script that lays the saved config over the defaults from
// /config.js. index.html loads it right after /config.js.
import { readConfig } from '../../lib/config.js'

export async function onRequestGet({ env }) {
  let saved = null
  try {
    saved = await readConfig(env)
  } catch (error) {
    console.error('reading saved config failed', error)
  }

  const body = saved
    ? `window.COUNTDOWN = Object.assign(window.COUNTDOWN || {}, ${JSON.stringify(saved)})\n`
    : '// Nothing saved from /admin yet: using the defaults in /config.js\n'

  return new Response(body, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  })
}
