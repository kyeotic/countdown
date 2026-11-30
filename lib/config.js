// The config saved from /admin, kept in the CONFIG KV namespace. It overrides the defaults in
// public/config.js field by field.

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

export async function readConfig(env) {
  return (await env.CONFIG.get(CONFIG_KEY, 'json')) ?? null
}

/** Returns `{ config }` with only the known fields, or `{ error }` saying what's wrong. */
export function validateConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Expected a JSON object.' }
  }
  const { target, timeZone, phrase, doneMessage, background, position } = input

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
