// The config saved from /admin, kept in the CONFIG KV namespace. It overrides the defaults in
// public/config.js field by field. Deploys never touch it.
//
// Every saved config has a `version`: the shape of the config it was written in. To change the
// shape (add, rename or drop a field), bump CONFIG_VERSION and add a migration from the old
// version to MIGRATIONS. Old saved configs are upgraded each time they're read, so what you
// saved in /admin keeps working after the deploy; the next save writes the new version.

export const CONFIG_VERSION = 1

// version -> function that turns a config of that version into one of version + 1. Example:
//   1: (config) => ({ ...config, version: 2, subtitle: '' }),
const MIGRATIONS = {}

export const CONFIG_KEY = 'config'
export const BACKGROUND_PREFIX = 'background:'

export const POSITIONS = ['top', 'center', 'bottom']
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024

// '2027-01-01T00:00', with optional seconds and an optional 'Z' or '+hh:mm' offset.
const TARGET_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})?$/
// A file shipped in public/ ('cover.jpg'), or an image uploaded from /admin.
const STATIC_IMAGE_PATTERN = /^[\w-]+\.(jpe?g|png|webp|avif|gif)$/i
const UPLOADED_IMAGE_PATTERN = /^\/api\/background\?v=([a-z0-9]{1,40})$/

export function uploadedImageVersion(background) {
  return UPLOADED_IMAGE_PATTERN.exec(background ?? '')?.[1] ?? null
}

export function newImageVersion() {
  const random = crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
  return `${Date.now().toString(36)}${random}`
}

/**
 * Upgrades a saved config to CONFIG_VERSION. Configs saved before versioning count as version 1.
 * Returns null for one this code can't read: from a newer deploy (after a rollback), or with a
 * version that has no migration.
 */
export function migrate(config) {
  let current = { version: 1, ...config }
  while (
    Number.isInteger(current.version) &&
    current.version < CONFIG_VERSION
  ) {
    const step = MIGRATIONS[current.version]
    if (!step) return null
    current = step(current)
  }
  return current.version === CONFIG_VERSION ? current : null
}

/** The saved config, upgraded to CONFIG_VERSION, or null (nothing saved, or unreadable). */
export async function readConfig(env) {
  const saved = await env.CONFIG.get(CONFIG_KEY, 'json')
  if (!saved) return null
  const config = migrate(saved)
  if (!config) {
    console.warn(
      `saved config has version ${saved.version}, this deploy reads ${CONFIG_VERSION}: using the defaults`,
    )
  }
  return config
}

/** Returns `{ config }` with only the known fields, or `{ error }` saying what's wrong. */
export function validateConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Expected a JSON object.' }
  }
  // A config page left open across a deploy sends the version it loaded; upgrade that too.
  const current = migrate(input)
  if (!current) {
    return {
      error:
        'The config page is out of date. Reload it and make your change again.',
    }
  }
  const { target, timeZone, phrase, doneMessage, background, position } =
    current

  if (
    typeof target !== 'string' ||
    !TARGET_PATTERN.test(target) ||
    Number.isNaN(new Date(target).getTime())
  ) {
    return { error: 'Pick a valid date and time.' }
  }
  if (timeZone !== undefined && timeZone !== null) {
    if (typeof timeZone !== 'string' || !isTimeZone(timeZone)) {
      return { error: `Unknown time zone "${timeZone}".` }
    }
  }
  for (const [name, value] of [
    ['Phrase', phrase],
    ['Done message', doneMessage],
  ]) {
    if (typeof value !== 'string' || !value.trim()) {
      return { error: `${name} can't be empty.` }
    }
    if (value.length > 200) {
      return { error: `${name} is too long (200 characters at most).` }
    }
  }
  if (!POSITIONS.includes(position)) {
    return { error: `Position must be one of ${POSITIONS.join(', ')}.` }
  }
  if (
    typeof background !== 'string' ||
    !(
      STATIC_IMAGE_PATTERN.test(background) ||
      UPLOADED_IMAGE_PATTERN.test(background)
    )
  ) {
    return { error: 'Unknown background image.' }
  }

  return {
    config: {
      version: CONFIG_VERSION,
      target,
      timeZone: timeZone || null,
      phrase: phrase.trim(),
      doneMessage: doneMessage.trim(),
      background,
      position,
    },
  }
}

function isTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en', { timeZone })
    return true
  } catch {
    return false
  }
}

export function json(body, init = {}) {
  return Response.json(body, {
    ...init,
    headers: { 'Cache-Control': 'no-store', ...init.headers },
  })
}
