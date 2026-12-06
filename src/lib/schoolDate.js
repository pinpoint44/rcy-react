export const SCHOOL_TIME_ZONE = 'Asia/Manila'

// Today's date as YYYY-MM-DD on the school's clock.
export const todayInSchool = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: SCHOOL_TIME_ZONE }).format(new Date())