export const NO_PERMISSION = "You don't have permission to do that."

const DEFAULTS = {
  '42501': NO_PERMISSION,
  '23505': 'That already exists.',
  '23503': "That is still in use elsewhere, so it can't be removed.",
}

// overrides lets a feature supply its own wording for a specific error code.
// P0001 is a rule written into the database (for example "Only the President
// can approve or reject events."). Those messages are written for people,
// so we show them as they are.
export const friendlyError = (error, overrides = {}) => {
  if (overrides[error?.code]) return overrides[error.code]
  if (error?.code === 'P0001' && error.message) return error.message
  return DEFAULTS[error?.code] ?? 'Something went wrong. Please try again.'
}