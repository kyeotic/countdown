// /admin/api/config (behind Access, see ../_middleware.js)
//   GET     the saved config (null if nothing is saved), its version and who is signed in
//   PUT     save a new config
//   DELETE  forget the saved config, so the page goes back to the defaults in /config.js
import {
  BACKGROUND_PREFIX,
  CONFIG_KEY,
  CONFIG_VERSION,
  json,
  readConfig,
  uploadedImageVersion,
  validateConfig,
} from '../../../lib/config.js'

export async function onRequestGet({ env, data }) {
  return json({
    config: await readConfig(env),
    version: CONFIG_VERSION,
    email: data.user.email,
  })
}

export async function onRequestPut({ request, env }) {
  let input
  try {
    input = await request.json()
  } catch {
    return json({ error: 'Expected a JSON body.' }, { status: 400 })
  }

  const { config, error } = validateConfig(input)
  if (error) return json({ error }, { status: 400 })

  const version = uploadedImageVersion(config.background)
  if (version && !(await imageExists(env, version))) {
    return json(
      { error: 'That background image is gone. Upload it again.' },
      { status: 400 },
    )
  }

  await env.CONFIG.put(CONFIG_KEY, JSON.stringify(config))
  await deleteImagesExcept(env, version)
  return json({ config })
}

export async function onRequestDelete({ env }) {
  await env.CONFIG.delete(CONFIG_KEY)
  await deleteImagesExcept(env, null)
  return json({ config: null })
}

async function imageExists(env, version) {
  const image = await env.CONFIG.get(BACKGROUND_PREFIX + version, 'stream')
  await image?.cancel()
  return Boolean(image)
}

// Uploads that the saved config no longer points at (replaced, or never saved).
async function deleteImagesExcept(env, keepVersion) {
  const keep = keepVersion ? BACKGROUND_PREFIX + keepVersion : null
  let cursor
  do {
    const page = await env.CONFIG.list({ prefix: BACKGROUND_PREFIX, cursor })
    await Promise.all(
      page.keys
        .filter(({ name }) => name !== keep)
        .map(({ name }) => env.CONFIG.delete(name)),
    )
    cursor = page.list_complete ? undefined : page.cursor
  } while (cursor)
}
