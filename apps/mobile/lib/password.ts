export const PASSWORD_MIN_LENGTH = 8;

// Matches common keyboard special characters, e.g. @ ! # $ % ^ & * etc.
const SPECIAL_CHAR_REGEX = /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/;'~`]/;

export const PASSWORD_HINT =
  "At least 8 characters, including 1 special character (e.g. @, !, #).";

export function isValidPassword(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH && SPECIAL_CHAR_REGEX.test(password);
}
