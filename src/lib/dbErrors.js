export const NO_PERMISSION = "You don't have permission to do that."

// 42501 is the database's "not allowed" error (covers row-level security too).
export const friendlyError = (error) =>
  error?.code === '42501' ? NO_PERMISSION : 'Something went wrong. Please try again.'