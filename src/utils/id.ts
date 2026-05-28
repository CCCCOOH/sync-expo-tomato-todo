/**
 * ID generation utility.
 *
 * All entities in the system use UUID v4 as primary keys.
 * This ensures ID uniqueness across local storage and
 * future cloud sync scenarios.
 *
 * Uses a polyfill for environments where crypto.randomUUID()
 * is not available (e.g. React Native).
 */

function uuidv4(): string {
  // Prefer the native implementation when available (web, Node 19+)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for React Native and older environments
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Generate a new UUID v4 string */
export function generateId(): string {
  return uuidv4();
}

/** Validate whether a string is a valid UUID format */
export function isValidId(id: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}
