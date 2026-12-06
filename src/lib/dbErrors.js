export const NO_PERMISSION = "You don't have permission to do that."

const DEFAULTS = {
  '42501': NO_PERMISSION,
  '23505': 'That already exists.',
  '23503': "That is still in use elsewhere, so it can't be removed.",
}

// overrides lets a feature supply its own wording for a specific error code,
// for example { '23505': 'A member with this name already exists.' }
export const friendlyError = (error, overrides = {}) =>
  overrides[error?.code] ??
  DEFAULTS[error?.code] ??
  'Something went wrong. Please try again.'