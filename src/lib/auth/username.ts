const SYNTHETIC_DOMAIN = 'accounts.skillwings.local';

/**
 * Normalizes a custom academy username (PRD v2.2 decision #16).
 */
export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

/**
 * Maps a custom username to an internal synthetic email identifier (legacy/optional helper).
 * Real student/buyer email addresses are stored separately on `profiles.email`
 * so accounts work without requiring kids to own an email inbox.
 */
export function usernameToAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@${SYNTHETIC_DOMAIN}`;
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9._-]{3,32}$/.test(normalizeUsername(username));
}
