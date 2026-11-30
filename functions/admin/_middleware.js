// Everything under /admin (the page and its API) needs a Cloudflare Access login.
import { verifyAccess } from '../../lib/access.js'

export async function onRequest(context) {
  const user = await verifyAccess(context.request, context.env)
  if (!user) {
    const isApi = new URL(context.request.url).pathname.startsWith(
      '/admin/api/',
    )
    return isApi
      ? Response.json({ error: 'Not signed in.' }, { status: 401 })
      : new Response(
          'Sign in at https://countdown.kye.dev/admin to change the countdown.\n',
          {
            status: 401,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          },
        )
  }
  context.data.user = user
  const response = await context.next()
  // Keep the admin page and its API out of shared caches.
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', 'private, no-store')
  return new Response(response.body, { status: response.status, headers })
}
