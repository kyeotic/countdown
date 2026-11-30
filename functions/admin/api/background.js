// PUT /admin/api/background (behind Access): upload a background image. The body is the image
// itself. It's stored under a new version and only shows on the countdown once a config that
// points at it is saved; saving deletes the uploads it doesn't use.
import {
  BACKGROUND_PREFIX,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  json,
  newImageVersion,
} from '../../../lib/config.js'

export async function onRequestPut({ request, env }) {
  const type = (request.headers.get('Content-Type') ?? '').split(';')[0].trim()
  if (!IMAGE_TYPES.includes(type)) {
    return json({ error: 'Upload a JPEG, PNG or WebP image.' }, { status: 415 })
  }

  const image = await request.arrayBuffer()
  if (image.byteLength === 0) {
    return json({ error: 'The image is empty.' }, { status: 400 })
  }
  if (image.byteLength > MAX_IMAGE_BYTES) {
    return json({ error: 'The image is over 10 MB.' }, { status: 413 })
  }

  const version = newImageVersion()
  await env.CONFIG.put(BACKGROUND_PREFIX + version, image, {
    metadata: { type },
  })
  return json({ background: `/api/background?v=${version}` })
}
