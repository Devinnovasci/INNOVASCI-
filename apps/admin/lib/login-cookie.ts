/**
 * Remembers the email a failed sign-in attempt used, so the form comes back
 * filled in. The value is a short-lived http-only cookie rather than a query
 * parameter, which would leak the address into logs and analytics.
 */
export const LOGIN_EMAIL_COOKIE = "cpms-login-email";
export const LOGIN_EMAIL_MAX_AGE = 300;
